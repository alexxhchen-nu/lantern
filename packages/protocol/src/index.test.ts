import { describe, expect, it } from "vitest";
import type { Feed, ProxyHealthResponse, StorageAdapter } from "./index.js";

describe("@lantern/protocol contracts", () => {
  it("preserves raw rsshub:// feed URLs in Feed contract", () => {
    const feed: Feed = {
      id: "feed-1",
      title: "Sample RSSHub Feed",
      rawUrl: "rsshub://github/issue/follow/follow",
      siteUrl: "https://github.com",
      groupId: null,
      etag: null,
      lastModified: null,
      lastFetchedAt: null
    };
    expect(feed.rawUrl.startsWith("rsshub://")).toBe(true);
  });

  it("models ProxyHealthResponse and StorageAdapter types", () => {
    const health: ProxyHealthResponse = { ok: true, service: "lantern-proxy" };
    const adapterKeys: Array<keyof StorageAdapter> = [
      "listGroups",
      "listFeeds",
      "listArticles",
      "listSnippets"
    ];
    expect(health.ok).toBe(true);
    expect(adapterKeys).toHaveLength(4);
  });
});
