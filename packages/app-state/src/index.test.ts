import { describe, expect, it } from "vitest";
import type { Article } from "@lantern/protocol";
import {
  CURATED_STARTER_PACKS,
  DEFAULT_APPEARANCE_PREFERENCES,
  clampFontScale,
  clampGlassBlur,
  clampGlassOpacity,
  clampReadingMeasure,
  filterArticlesByView,
  getResolvedPreviewUrl,
  parseSubscriptionsInput,
  sanitizeAppearancePreferences,
  stepSelectedArticleId
} from "./index.js";

describe("@lantern/app-state headless logic", () => {
  const sample: Article[] = [
    {
      id: "1",
      feedId: "f1",
      guid: "g1",
      title: "Unread article",
      url: "https://example.com/1",
      author: null,
      summary: "s1",
      contentHtml: "<p>1</p>",
      thumbnailUrl: null,
      publishedAt: 200,
      isRead: false,
      isStarred: false
    },
    {
      id: "2",
      feedId: "f2",
      guid: "g2",
      title: "Starred read article",
      url: "https://example.com/2",
      author: null,
      summary: "s2",
      contentHtml: "<p>2</p>",
      thumbnailUrl: null,
      publishedAt: 100,
      isRead: true,
      isStarred: true
    },
    {
      id: "3",
      feedId: "f1",
      guid: "g3",
      title: "Starred archived article",
      url: "https://example.com/3",
      author: null,
      summary: "s3",
      contentHtml: "<p>3</p>",
      thumbnailUrl: null,
      publishedAt: 150,
      isRead: false,
      isStarred: true,
      isArchived: true
    },
    {
      id: "4",
      feedId: "f2",
      guid: "g4",
      title: "Plain archived article",
      url: "https://example.com/4",
      author: null,
      summary: "s4",
      contentHtml: "<p>4</p>",
      thumbnailUrl: null,
      publishedAt: 120,
      isRead: false,
      isStarred: false,
      isArchived: true
    }
  ];

  it("filters unread, starred, and feed-scoped views while excluding archived except in starred", () => {
    expect(filterArticlesByView(sample, "unread").map((a) => a.id)).toEqual(["1"]);
    expect(filterArticlesByView(sample, "all").map((a) => a.id)).toEqual(["1", "2"]);
    expect(filterArticlesByView(sample, "home").map((a) => a.id)).toEqual(["1", "2"]);
    expect(filterArticlesByView(sample, "today").map((a) => a.id)).toEqual(["1", "2"]);
    expect(filterArticlesByView(sample, "all", "f1").map((a) => a.id)).toEqual(["1"]);
    expect(filterArticlesByView(sample, "starred").map((a) => a.id)).toEqual(["2", "3"]);
    expect(filterArticlesByView(sample, "all", "f2").map((a) => a.id)).toEqual(["2"]);
  });

  it("steps keyboard selection j/k cleanly with bounds clamping", () => {
    expect(stepSelectedArticleId(sample, "1", 1)).toBe("2");
    expect(stepSelectedArticleId(sample, "4", 1)).toBe("4");
    expect(stepSelectedArticleId(sample, "2", -1)).toBe("1");
    expect(stepSelectedArticleId(sample, "1", -1)).toBe("1");
  });

  it("clamps typography scale between 0.85 and 1.30", () => {
    expect(clampFontScale(0.5)).toBe(0.85);
    expect(clampFontScale(1.12)).toBe(1.12);
    expect(clampFontScale(2.0)).toBe(1.3);
    expect(clampFontScale(Number.NaN)).toBe(1);
  });

  it("clamps glass blur, glass opacity, and reading measure and sanitizes appearance preferences", () => {
    expect(clampGlassBlur(-10)).toBe(0);
    expect(clampGlassBlur(13.6)).toBe(14);
    expect(clampGlassBlur(100)).toBe(32);

    expect(clampGlassOpacity(0.1)).toBe(0.55);
    expect(clampGlassOpacity(0.85)).toBe(0.85);
    expect(clampGlassOpacity(1.5)).toBe(1);

    expect(clampReadingMeasure(20)).toBe(34);
    expect(clampReadingMeasure(42.4)).toBe(42);
    expect(clampReadingMeasure(99)).toBe(46);

    expect(DEFAULT_APPEARANCE_PREFERENCES.preset).toBe("museum");
    expect(sanitizeAppearancePreferences(null)).toEqual(DEFAULT_APPEARANCE_PREFERENCES);
    expect(
      sanitizeAppearancePreferences({
        preset: "invalid" as never,
        colorScheme: "dark",
        glassBlur: 99,
        glassOpacity: 0.2,
        readingMeasure: 12,
        bodyFont: "serif",
        fontScale: 2,
        hideUnreadBadges: true,
        showCovers: "yes" as never,
        timelineLayout: "card"
      })
    ).toEqual({
      preset: "museum",
      colorScheme: "dark",
      glassBlur: 32,
      glassOpacity: 0.55,
      readingMeasure: 34,
      bodyFont: "serif",
      fontScale: 1.3,
      hideUnreadBadges: true,
      showCovers: false,
      timelineLayout: "card"
    });
  });

  it("resolves rsshub:// preview URLs via @lantern/feed-engine", () => {
    expect(getResolvedPreviewUrl({ rawUrl: "rsshub://demo/route" })).toBe(
      "https://rsshub.botgrove.me/demo/route"
    );
  });

  it("provides curated starter packs with feeds and articles", () => {
    expect(CURATED_STARTER_PACKS.length).toBeGreaterThanOrEqual(3);
    expect(CURATED_STARTER_PACKS[0]?.feeds.length).toBeGreaterThan(0);
    expect(CURATED_STARTER_PACKS[0]?.articles.length).toBeGreaterThan(0);
  });

  it("parses OPML XML and direct rsshub:// or HTTP URLs into feeds and articles", () => {
    const opml = `<opml version="2.0"><body><outline text="Matrix" title="Matrix" xmlUrl="rsshub://sspai/matrix" htmlUrl="https://sspai.com"/></body></opml>`;
    const fromOpml = parseSubscriptionsInput(opml, 1000);
    expect(fromOpml.feeds).toHaveLength(1);
    expect(fromOpml.feeds[0]?.rawUrl).toBe("rsshub://sspai/matrix");
    expect(fromOpml.articles).toHaveLength(1);

    const fromUrls = parseSubscriptionsInput("rsshub://demo/feed\nhttps://example.com/rss.xml", 2000);
    expect(fromUrls.feeds).toHaveLength(2);
    expect(fromUrls.articles).toHaveLength(2);
  });
});
