import { describe, expect, it } from "vitest";
import type {
  Feed,
  FeedSyncStatus,
  ProxyErrorResponse,
  ProxyHealthResponse,
  StorageAdapter
} from "./index.js";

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

  it("models ProxyHealthResponse, ProxyErrorResponse, FeedSyncStatus, and StorageAdapter types", () => {
    const health: ProxyHealthResponse = { ok: true, service: "lantern-proxy" };
    const proxyErr: ProxyErrorResponse = { ok: false, error: "Blocked host", code: "SSRF_BLOCKED" };
    const syncStatus: FeedSyncStatus = { status: "error", error: "Timeout", updatedAt: 1234 };
    const adapterKeys: Array<keyof StorageAdapter> = [
      "listGroups",
      "listFeeds",
      "deleteFeed",
      "listArticles",
      "listSnippets",
      "deleteSnippet"
    ];
    expect(health.ok).toBe(true);
    expect(proxyErr.ok).toBe(false);
    expect(syncStatus.status).toBe("error");
    expect(adapterKeys).toHaveLength(6);
  });
});
