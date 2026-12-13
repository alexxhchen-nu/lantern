import type { Feed, Group } from "@lantern/protocol";
import { parseOpml as parseOpmlDocument, type Opml } from "feedsmith";

export interface OpmlFeedEntry {
  title: string;
  rawUrl: string;
  siteUrl: string | null;
  groupName: string | null;
}

export interface ParsedOpmlResult {
  groups: string[];
  feeds: OpmlFeedEntry[];
}

function collectOutlines(
  outlines: Array<Opml.Outline<string>> | undefined,
  currentGroup: string | null,
  groups: string[],
  groupSet: Set<string>,
  feeds: OpmlFeedEntry[],
  seenUrls: Set<string>
): void {
  if (!outlines) return;

  for (const outline of outlines) {
    const rawUrl = outline.xmlUrl?.trim();
    const label = outline.title?.trim() || outline.text?.trim() || "";

    if (rawUrl) {
      const key = rawUrl.toLowerCase();
      if (!seenUrls.has(key)) {
        seenUrls.add(key);
        feeds.push({
          title: label || rawUrl,
          rawUrl,
          siteUrl: outline.htmlUrl?.trim() || null,
          groupName: currentGroup
        });
      }
    }

    if (outline.outlines && outline.outlines.length > 0) {
      const nextGroup = label || currentGroup;
      if (nextGroup && !groupSet.has(nextGroup)) {
        groupSet.add(nextGroup);
        groups.push(nextGroup);
      }
      collectOutlines(outline.outlines, nextGroup, groups, groupSet, feeds, seenUrls);
    }
  }
}

/**
 * Pure DOM-free OPML 1.0/2.0 parser extracting groups and deduplicated feeds
 * while keeping rsshub:// URLs verbatim until fetch time.
 */
export function parseOpml(opmlXml: string): ParsedOpmlResult {
  const trimmed = opmlXml.trim();
  if (!trimmed) return { groups: [], feeds: [] };

  let doc: Opml.Document<string>;
  try {
    doc = parseOpmlDocument(trimmed);
  } catch {
    return { groups: [], feeds: [] };
  }

  const groups: string[] = [];
  const groupSet = new Set<string>();
  const feeds: OpmlFeedEntry[] = [];
  const seenUrls = new Set<string>();

  collectOutlines(doc.body?.outlines, null, groups, groupSet, feeds, seenUrls);

  return { groups, feeds };
}

function escapeXmlAttr(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function formatFeedOutline(
  feed: Pick<Feed, "title" | "rawUrl" | "siteUrl">,
  indent: string
): string {
  const title = escapeXmlAttr(feed.title);
  const xmlUrl = escapeXmlAttr(feed.rawUrl);
  const htmlAttr = feed.siteUrl ? ` htmlUrl="${escapeXmlAttr(feed.siteUrl)}"` : "";
  return `${indent}<outline type="rss" text="${title}" title="${title}" xmlUrl="${xmlUrl}"${htmlAttr} />`;
}

/**
 * Pure DOM-free OPML 2.0 serializer preserving group hierarchy, rsshub:// raw URLs,
 * and escaped XML attributes.
 */
export function serializeOpml(
  groups: readonly Pick<Group, "id" | "name" | "sortOrder">[],
  feeds: readonly Pick<Feed, "title" | "rawUrl" | "siteUrl" | "groupId">[],
  options: { title?: string; now?: Date } = {}
): string {
  const sortedGroups = [...groups].sort((a, b) => a.sortOrder - b.sortOrder);
  const groupIds = new Set(sortedGroups.map((g) => g.id));
  const docTitle = escapeXmlAttr(options.title?.trim() || "Lantern Subscriptions");
  const dateCreated = (options.now ?? new Date()).toUTCString();
  const lines: string[] = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<opml version="2.0">',
    "  <head>",
    `    <title>${docTitle}</title>`,
    `    <dateCreated>${escapeXmlAttr(dateCreated)}</dateCreated>`,
    "  </head>",
    "  <body>"
  ];

  for (const group of sortedGroups) {
    const memberFeeds = feeds.filter((f) => f.groupId === group.id);
    if (memberFeeds.length === 0) continue;
    const name = escapeXmlAttr(group.name);
    lines.push(`    <outline text="${name}" title="${name}">`);
    for (const feed of memberFeeds) {
      lines.push(formatFeedOutline(feed, "      "));
    }
    lines.push("    </outline>");
  }

  for (const feed of feeds) {
    if (!feed.groupId || !groupIds.has(feed.groupId)) {
      lines.push(formatFeedOutline(feed, "    "));
    }
  }

  lines.push("  </body>", "</opml>");
  return lines.join("\n");
}
