import { parseFeed, type AtomFeed, type JsonFeed, type RdfFeed, type RssFeed } from "feedsmith";
import type { Article } from "@lantern/protocol";
import { decodeFeedBytes } from "./decode.js";

export type ParseFeedResult =
  | {
      ok: true;
      format: "rss" | "atom" | "rdf" | "json";
      title: string | null;
      siteUrl: string | null;
      articles: Article[];
    }
  | {
      ok: false;
      error: string;
    };

function toHex(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let hex = "";
  for (let i = 0; i < bytes.length; i++) {
    hex += (bytes[i] ?? 0).toString(16).padStart(2, "0");
  }
  return hex;
}

/**
 * Computes a deterministic 64-char hex SHA-256 ID scoped by feedId and guidOrLink.
 */
export async function computeArticleId(feedId: string, guidOrLink: string): Promise<string> {
  const input = new TextEncoder().encode(`${feedId}\0${guidOrLink}`);
  const digest = await crypto.subtle.digest("SHA-256", input);
  return toHex(digest);
}

function stripTagsToText(htmlOrText: string, maxLength = 240): string {
  const plain = htmlOrText
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
  if (plain.length <= maxLength) return plain;
  return `${plain.slice(0, maxLength - 1).trimEnd()}…`;
}

function parseTimestamp(value: string | undefined, fallbackNow: number): number {
  if (!value) return fallbackNow;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : fallbackNow;
}

function normalizeUrl(raw: string | undefined): string | null {
  const trimmed = raw?.trim();
  if (!trimmed) return null;
  return trimmed;
}

function resolveAuthorName(
  authors: Array<{ name?: string; email?: string } | undefined> | undefined,
  dcCreators: Array<string> | undefined,
  feedTitle: string | null
): string | null {
  const firstAuthor = authors?.find((a) => a?.name?.trim() || a?.email?.trim());
  const fromAuthor = firstAuthor?.name?.trim() || firstAuthor?.email?.trim();
  if (fromAuthor) return fromAuthor;
  const fromDc = dcCreators?.find((c) => c.trim())?.trim();
  if (fromDc) return fromDc;
  return feedTitle;
}

interface RawNormalizedItem {
  guidRaw: string | null;
  title: string;
  url: string | null;
  author: string | null;
  contentHtml: string;
  summary: string;
  thumbnailUrl: string | null;
  publishedAt: number;
}

function extractRssItems(feed: RssFeed.Feed<string>, feedTitle: string | null, now: number): RawNormalizedItem[] {
  return (feed.items ?? []).map((item) => {
    const title = item.title?.trim() || "Untitled";
    const url = normalizeUrl(item.link) ?? normalizeUrl(item.atom?.links?.[0]?.href);
    const guidRaw = item.guid?.value?.trim() || null;
    const rawHtml =
      item.content?.encoded?.trim() ||
      item.atom?.content?.value?.trim() ||
      item.description?.trim() ||
      "";
    const summarySrc = item.description?.trim() || item.atom?.summary?.value?.trim() || rawHtml;
    const enclosureThumb = item.enclosures?.find((e) => e.type?.startsWith("image/"))?.url;
    const mediaThumb =
      item.media?.thumbnails?.[0]?.url ??
      item.media?.contents?.find((c) => c.medium === "image" || c.type?.startsWith("image/"))?.url;
    return {
      guidRaw,
      title,
      url,
      author: resolveAuthorName(item.authors, item.dc?.creators, feedTitle),
      contentHtml: rawHtml,
      summary: stripTagsToText(summarySrc),
      thumbnailUrl: normalizeUrl(mediaThumb ?? enclosureThumb),
      publishedAt: parseTimestamp(item.pubDate ?? item.dc?.dates?.[0], now)
    };
  });
}

function pickAtomLink(links: Array<AtomFeed.Link<string>> | undefined): string | null {
  if (!links || links.length === 0) return null;
  const alternate = links.find((l) => !l.rel || l.rel === "alternate");
  return normalizeUrl(alternate?.href ?? links[0]?.href);
}

function extractAtomItems(feed: AtomFeed.Feed<string>, feedTitle: string | null, now: number): RawNormalizedItem[] {
  return (feed.entries ?? []).map((entry) => {
    const title = entry.title?.value?.trim() || "Untitled";
    const url = pickAtomLink(entry.links);
    const guidRaw = entry.id?.trim() || null;
    const rawHtml =
      entry.content?.value?.trim() ||
      entry.summary?.value?.trim() ||
      "";
    const summarySrc = entry.summary?.value?.trim() || rawHtml;
    const mediaThumb =
      entry.media?.thumbnails?.[0]?.url ??
      entry.media?.contents?.find((c) => c.medium === "image" || c.type?.startsWith("image/"))?.url;
    return {
      guidRaw,
      title,
      url,
      author: resolveAuthorName(entry.authors, entry.dc?.creators, feedTitle),
      contentHtml: rawHtml,
      summary: stripTagsToText(summarySrc),
      thumbnailUrl: normalizeUrl(mediaThumb),
      publishedAt: parseTimestamp(entry.published ?? entry.updated ?? entry.dc?.dates?.[0], now)
    };
  });
}

function extractRdfItems(feed: RdfFeed.Feed<string>, feedTitle: string | null, now: number): RawNormalizedItem[] {
  return (feed.items ?? []).map((item) => {
    const title = item.title?.trim() || "Untitled";
    const url = normalizeUrl(item.link);
    const guidRaw = item.rdf?.about?.trim() || null;
    const rawHtml = item.content?.encoded?.trim() || item.description?.trim() || "";
    const summarySrc = item.description?.trim() || rawHtml;
    const mediaThumb =
      item.media?.thumbnails?.[0]?.url ??
      item.media?.contents?.find((c) => c.medium === "image" || c.type?.startsWith("image/"))?.url;
    return {
      guidRaw,
      title,
      url,
      author: resolveAuthorName(undefined, item.dc?.creators, feedTitle),
      contentHtml: rawHtml,
      summary: stripTagsToText(summarySrc),
      thumbnailUrl: normalizeUrl(mediaThumb),
      publishedAt: parseTimestamp(item.dc?.dates?.[0], now)
    };
  });
}

function extractJsonItems(feed: JsonFeed.Feed<string>, feedTitle: string | null, now: number): RawNormalizedItem[] {
  return (feed.items ?? []).map((item) => {
    const title = item.title?.trim() || "Untitled";
    const url = normalizeUrl(item.url) ?? normalizeUrl(item.external_url);
    const guidRaw = item.id?.trim() || null;
    const rawHtml =
      item.content_html?.trim() ||
      (item.content_text ? `<p>${item.content_text.trim()}</p>` : "") ||
      item.summary?.trim() ||
      "";
    const summarySrc = item.summary?.trim() || item.content_text?.trim() || rawHtml;
    return {
      guidRaw,
      title,
      url,
      author: resolveAuthorName(item.authors, undefined, feedTitle),
      contentHtml: rawHtml,
      summary: stripTagsToText(summarySrc),
      thumbnailUrl: normalizeUrl(item.image ?? item.banner_image),
      publishedAt: parseTimestamp(item.date_published ?? item.date_modified, now)
    };
  });
}

/**
 * Decodes raw bytes and parses RSS 2.0, Atom 1.0, RDF, or JSON Feed into normalized articles.
 * Never throws on malformed payloads; returns a structured ParseFeedResult failure instead.
 */
export async function parseFeedBytes(input: {
  feedId: string;
  bytes: Uint8Array;
  contentType?: string | null;
  now?: number;
}): Promise<ParseFeedResult> {
  const now = input.now ?? Date.now();
  const decoded = decodeFeedBytes(input.bytes, input.contentType);
  const trimmed = decoded.trim();
  if (!trimmed) {
    return { ok: false, error: "Empty feed payload" };
  }

  let parsed: ReturnType<typeof parseFeed<string>>;
  try {
    parsed = parseFeed(trimmed);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to parse feed";
    return { ok: false, error: message };
  }

  let feedTitle: string | null = null;
  let siteUrl: string | null = null;
  let rawItems: RawNormalizedItem[] = [];

  if (parsed.format === "rss") {
    feedTitle = parsed.feed.title?.trim() || null;
    siteUrl = normalizeUrl(parsed.feed.link);
    rawItems = extractRssItems(parsed.feed, feedTitle, now);
  } else if (parsed.format === "atom") {
    feedTitle = parsed.feed.title?.value?.trim() || null;
    siteUrl = pickAtomLink(parsed.feed.links);
    rawItems = extractAtomItems(parsed.feed, feedTitle, now);
  } else if (parsed.format === "rdf") {
    feedTitle = parsed.feed.title?.trim() || null;
    siteUrl = normalizeUrl(parsed.feed.link);
    rawItems = extractRdfItems(parsed.feed, feedTitle, now);
  } else if (parsed.format === "json") {
    feedTitle = parsed.feed.title?.trim() || null;
    siteUrl = normalizeUrl(parsed.feed.home_page_url);
    rawItems = extractJsonItems(parsed.feed, feedTitle, now);
  }

  const articles: Article[] = await Promise.all(
    rawItems.map(async (item) => {
      const guidOrLink = item.guidRaw || item.url || `${item.title}|${item.publishedAt}`;
      const id = await computeArticleId(input.feedId, guidOrLink);
      return {
        id,
        feedId: input.feedId,
        guid: guidOrLink,
        title: item.title,
        url: item.url,
        author: item.author,
        summary: item.summary,
        contentHtml: item.contentHtml,
        thumbnailUrl: item.thumbnailUrl,
        publishedAt: item.publishedAt,
        isRead: false,
        isStarred: false
      };
    })
  );

  return {
    ok: true,
    format: parsed.format,
    title: feedTitle,
    siteUrl,
    articles
  };
}
