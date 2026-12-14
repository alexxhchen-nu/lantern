// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import type {
  Article,
  Feed,
  FeedFetcher,
  Group,
  StorageAdapter,
  SyncAdapter,
  ThemeSnippet
} from "@lantern/protocol";
import {
  DEFAULT_APPEARANCE_PREFERENCES,
  useLanternWorkspace,
  type LanternPorts
} from "./index.js";

function createTestStorageAdapter(): StorageAdapter {
  const groups = new Map<string, Group>();
  const feeds = new Map<string, Feed>();
  const articles = new Map<string, Article>();
  const snippets = new Map<string, ThemeSnippet>();

  return {
    listGroups: async () => [...groups.values()].sort((a, b) => a.sortOrder - b.sortOrder),
    upsertGroup: async (g) => {
      groups.set(g.id, g);
    },
    deleteGroup: async (groupId) => {
      groups.delete(groupId);
      for (const [id, f] of feeds.entries()) {
        if (f.groupId === groupId) feeds.set(id, { ...f, groupId: null });
      }
    },
    listFeeds: async () => [...feeds.values()],
    upsertFeed: async (f) => {
      feeds.set(f.id, f);
    },
    deleteFeed: async (feedId) => {
      feeds.delete(feedId);
      for (const [id, a] of articles.entries()) {
        if (a.feedId === feedId) articles.delete(id);
      }
    },
    listArticles: async (feedId) =>
      [...articles.values()]
        .filter((a) => (feedId ? a.feedId === feedId : true))
        .sort((a, b) => b.publishedAt - a.publishedAt),
    upsertArticles: async (items) => {
      for (const item of items) {
        const prev = articles.get(item.id);
        articles.set(
          item.id,
          prev
            ? {
                ...item,
                isRead: prev.isRead,
                isStarred: prev.isStarred,
                isArchived: Boolean(prev.isArchived)
              }
            : { ...item, isArchived: Boolean(item.isArchived) }
        );
      }
    },
    markArticleRead: async (id, isRead) => {
      const prev = articles.get(id);
      if (prev) articles.set(id, { ...prev, isRead });
    },
    toggleArticleStar: async (id, isStarred) => {
      const prev = articles.get(id);
      if (prev) articles.set(id, { ...prev, isStarred });
    },
    toggleArticleArchive: async (id, isArchived) => {
      const prev = articles.get(id);
      if (prev) articles.set(id, { ...prev, isArchived });
    },
    listSnippets: async () => [...snippets.values()],
    upsertSnippet: async (s) => {
      snippets.set(s.id, s);
    },
    deleteSnippet: async (id) => {
      snippets.delete(id);
    },
    listActionRules: async () => [],
    upsertActionRule: async () => {},
    deleteActionRule: async () => {}
  };
}

function createTestSync(): SyncAdapter {
  return { kind: "local", async syncNow() { return { syncedAt: Date.now() }; } };
}

describe("@lantern/app-state workspace hydration & refresh scenarios", () => {
  it("stays synchronously hydrated when no ports are provided", () => {
    const { result } = renderHook(() => useLanternWorkspace());
    expect(result.current.isHydrated).toBe(true);
    expect(result.current.feeds).toEqual([]);
  });

  it("Scenario: Reading state, feeds, and CSS snippets survive workspace remount via async hydration", async () => {
    const storage = createTestStorageAdapter();
    const fetcher: FeedFetcher = {
      async fetchFeed() {
        return {
          status: 304,
          notModified: true,
          contentType: null,
          bodyBytes: null,
          etag: null,
          lastModified: null
        };
      }
    };
    const ports: LanternPorts = { storage, fetcher, sync: createTestSync() };

    const firstMount = renderHook(() => useLanternWorkspace({ ports }));
    await waitFor(() => expect(firstMount.result.current.isHydrated).toBe(true));

    act(() => {
      firstMount.result.current.applyStarterPack("design-craft");
    });
    const targetId = firstMount.result.current.articles.find(
      (a) => !a.isRead && !a.isStarred
    )!.id;
    act(() => {
      firstMount.result.current.toggleRead(targetId);
      firstMount.result.current.toggleStar(targetId);
      firstMount.result.current.toggleArchive(targetId);
      firstMount.result.current.addSnippet("Quiet Ink", "body { opacity: 0.98; }");
    });

    // Wait a tick for write-through storage calls
    await waitFor(async () => {
      const persisted = (await storage.listArticles()).find((a) => a.id === targetId);
      expect(persisted?.isRead).toBe(true);
      expect(persisted?.isStarred).toBe(true);
      expect(persisted?.isArchived).toBe(true);
      expect((await storage.listSnippets()).length).toBe(1);
    });
    firstMount.unmount();

    const secondMount = renderHook(() => useLanternWorkspace({ ports }));
    expect(secondMount.result.current.isHydrated).toBe(false);
    await waitFor(() => expect(secondMount.result.current.isHydrated).toBe(true));

    expect(secondMount.result.current.feeds.length).toBeGreaterThan(0);
    const restored = secondMount.result.current.articles.find((a) => a.id === targetId);
    expect(restored?.isRead).toBe(true);
    expect(restored?.isStarred).toBe(true);
    expect(restored?.isArchived).toBe(true);
    expect(secondMount.result.current.snippets[0]?.name).toBe("Quiet Ink");

    // Archived & starred item is hidden from unread/all but preserved in starred
    expect(secondMount.result.current.visibleArticles.some((a) => a.id === targetId)).toBe(false);
    act(() => {
      secondMount.result.current.setView("starred");
    });
    expect(secondMount.result.current.visibleArticles.some((a) => a.id === targetId)).toBe(true);
  });

  it("Scenario: Mixed 200, 304, and failing feeds complete with error isolation and preserve read/star", async () => {
    const storage = createTestStorageAdapter();
    const feedA: Feed = {
      id: "feed-a",
      title: "Feed A",
      rawUrl: "https://a.example/rss.xml",
      siteUrl: "https://a.example",
      groupId: null,
      etag: '"a-v1"',
      lastModified: null,
      lastFetchedAt: 100
    };
    const feedB: Feed = {
      id: "feed-b",
      title: "Feed B",
      rawUrl: "https://b.example/rss.xml",
      siteUrl: "https://b.example",
      groupId: null,
      etag: '"b-v1"',
      lastModified: null,
      lastFetchedAt: 100
    };
    const feedC: Feed = {
      id: "feed-c",
      title: "Feed C",
      rawUrl: "https://c.example/rss.xml",
      siteUrl: "https://c.example",
      groupId: null,
      etag: null,
      lastModified: null,
      lastFetchedAt: 100
    };

    await storage.upsertFeed(feedA);
    await storage.upsertFeed(feedB);
    await storage.upsertFeed(feedC);
    await storage.upsertArticles([
      {
        id: "b-1",
        feedId: "feed-b",
        guid: "b-guid-1",
        title: "Existing B",
        url: "https://b.example/1",
        author: "B",
        summary: "Existing summary",
        contentHtml: "<p>B</p>",
        thumbnailUrl: null,
        publishedAt: 1000,
        isRead: false,
        isStarred: false
      }
    ]);

    const seenConditionals: Array<string | null | undefined> = [];
    const fetcher: FeedFetcher = {
      async fetchFeed(req) {
        seenConditionals.push(req.conditional?.etag);
        if (req.rawUrl === feedA.rawUrl) {
          return {
            status: 200,
            notModified: false,
            contentType: "application/rss+xml; charset=utf-8",
            etag: '"a-v2"',
            lastModified: "Tue, 02 Jan 2024 00:00:00 GMT",
            bodyBytes: new TextEncoder().encode(`<?xml version="1.0" encoding="UTF-8"?>
              <rss version="2.0"><channel><title>Feed A</title><link>https://a.example</link>
                <item><guid>a-guid-1</guid><title>Fresh A</title><link>https://a.example/1</link><description>New body</description></item>
              </channel></rss>`)
          };
        }
        if (req.rawUrl === feedB.rawUrl) {
          return {
            status: 304,
            notModified: true,
            contentType: null,
            bodyBytes: null,
            etag: '"b-v1"',
            lastModified: null
          };
        }
        throw new Error("Upstream timeout");
      }
    };

    const ports: LanternPorts = { storage, fetcher, sync: createTestSync() };
    const { result } = renderHook(() => useLanternWorkspace({ ports }));
    await waitFor(() => expect(result.current.isHydrated).toBe(true));

    await act(async () => {
      await result.current.refreshAllFeeds();
    });

    expect(seenConditionals).toEqual(['"a-v1"', '"b-v1"', null]);

    // Feed A received new article & updated etag
    const updatedFeedA = result.current.feeds.find((f) => f.id === "feed-a");
    expect(updatedFeedA?.etag).toBe('"a-v2"');
    const aArticle = result.current.articles.find((a) => a.feedId === "feed-a");
    expect(aArticle?.title).toBe("Fresh A");

    // Mark Feed A article read+starred, then re-fetch 200 -> preserved
    act(() => {
      result.current.toggleRead(aArticle!.id);
      result.current.toggleStar(aArticle!.id);
    });
    await act(async () => {
      await result.current.refreshFeed("feed-a");
    });
    const refetchedA = result.current.articles.find((a) => a.id === aArticle!.id);
    expect(refetchedA?.isRead).toBe(true);
    expect(refetchedA?.isStarred).toBe(true);

    // Feed B preserved existing articles & updated timestamp
    const updatedFeedB = result.current.feeds.find((f) => f.id === "feed-b");
    expect((updatedFeedB?.lastFetchedAt ?? 0) > 100).toBe(true);
    expect(result.current.articles.some((a) => a.id === "b-1")).toBe(true);

    // Feed C isolated error status
    expect(result.current.feedSyncStatus["feed-c"]?.status).toBe("error");
    expect(result.current.feedSyncStatus["feed-c"]?.error).toContain("Upstream timeout");
    expect(result.current.feedSyncStatus["feed-a"]?.status).toBe("idle");
  });

  it("caps concurrent feed refreshes at 4", async () => {
    const storage = createTestStorageAdapter();
    for (let i = 1; i <= 6; i++) {
      await storage.upsertFeed({
        id: `f-${i}`,
        title: `Feed ${i}`,
        rawUrl: `https://example.com/${i}.xml`,
        siteUrl: null,
        groupId: null,
        etag: null,
        lastModified: null,
        lastFetchedAt: null
      });
    }

    let inFlight = 0;
    let peak = 0;
    const fetcher: FeedFetcher = {
      async fetchFeed() {
        inFlight += 1;
        peak = Math.max(peak, inFlight);
        await new Promise((r) => setTimeout(r, 15));
        inFlight -= 1;
        return {
          status: 304,
          notModified: true,
          contentType: null,
          bodyBytes: null,
          etag: null,
          lastModified: null
        };
      }
    };

    const ports: LanternPorts = { storage, fetcher, sync: createTestSync() };
    const { result } = renderHook(() => useLanternWorkspace({ ports }));
    await waitFor(() => expect(result.current.isHydrated).toBe(true));

    await act(async () => {
      await result.current.refreshAllFeeds();
    });

    expect(peak).toBeLessThanOrEqual(4);
    expect(peak).toBeGreaterThan(1);
  });

  it("initializes, clamps, and resets Layer 1 appearance without modifying Layer 2 snippets", () => {
    const initialSnippets: ThemeSnippet[] = [
      { id: "snip-keep", name: "Keep", css: "body { opacity: 0.98; }", enabled: true }
    ];
    const { result } = renderHook(() =>
      useLanternWorkspace({
        snippets: initialSnippets,
        initialAppearance: {
          preset: "celadon",
          colorScheme: "dark",
          glassBlur: 12,
          glassOpacity: 0.9,
          readingMeasure: 44
        }
      })
    );

    expect(result.current.preset).toBe("celadon");
    expect(result.current.colorScheme).toBe("dark");
    expect(result.current.glassBlur).toBe(12);
    expect(result.current.glassOpacity).toBe(0.9);
    expect(result.current.readingMeasure).toBe(44);

    act(() => {
      result.current.setPreset("bamboo");
      result.current.setGlassBlur(80);
      result.current.setGlassOpacity(0.1);
      result.current.setReadingMeasure(100);
    });

    expect(result.current.preset).toBe("bamboo");
    expect(result.current.glassBlur).toBe(32);
    expect(result.current.glassOpacity).toBe(0.55);
    expect(result.current.readingMeasure).toBe(46);

    act(() => {
      result.current.resetAppearance();
    });

    expect(result.current.preset).toBe("museum");
    expect(result.current.appearance).toEqual(DEFAULT_APPEARANCE_PREFERENCES);
    expect(result.current.snippets).toEqual(initialSnippets);
  });

  it("Scenario: Creating, renaming, assigning, safely deleting groups, and exporting OPML 2.0", async () => {
    const storage = createTestStorageAdapter();
    const fetcher: FeedFetcher = {
      async fetchFeed() {
        return {
          status: 304,
          notModified: true,
          contentType: null,
          bodyBytes: null,
          etag: null,
          lastModified: null
        };
      }
    };
    const ports: LanternPorts = { storage, fetcher, sync: createTestSync() };
    const { result, unmount } = renderHook(() => useLanternWorkspace({ ports }));
    await waitFor(() => expect(result.current.isHydrated).toBe(true));

    act(() => {
      result.current.applyStarterPack("design-craft");
    });

    const targetFeed = result.current.feeds.find((f) => f.rawUrl.startsWith("rsshub://"))!;
    let createdGroupId = "";
    act(() => {
      const g = result.current.createGroup("My Curated");
      createdGroupId = g!.id;
      result.current.renameGroup(createdGroupId, "Reading Craft");
      result.current.assignFeedGroup(targetFeed.id, createdGroupId);
      result.current.renameFeed(targetFeed.id, "SSPAI Curated");
    });

    const opml = result.current.exportSubscriptionsToOpml();
    expect(opml).toContain('<opml version="2.0">');
    expect(opml).toContain('text="Reading Craft"');
    expect(opml).toContain('title="SSPAI Curated"');
    expect(opml).toContain('xmlUrl="rsshub://sspai/matrix"');

    // Deleting group preserves feeds & articles while resetting groupId to null
    const articleCountBefore = result.current.articles.length;
    act(() => {
      result.current.deleteGroup(createdGroupId);
    });
    expect(result.current.groups.some((g) => g.id === createdGroupId)).toBe(false);
    expect(result.current.feeds.find((f) => f.id === targetFeed.id)?.groupId).toBeNull();
    expect(result.current.articles).toHaveLength(articleCountBefore);

    await waitFor(async () => {
      const persisted = (await storage.listFeeds()).find((f) => f.id === targetFeed.id);
      expect(persisted?.title).toBe("SSPAI Curated");
      expect(persisted?.groupId).toBeNull();
    });
    unmount();
  });

  it("Scenario: Action rules auto-triage newly ingested articles while preserving manual state and previewing cleanly", async () => {
    const ruleStorage: StorageAdapter = {
      ...createTestStorageAdapter()
    };
    const storedRules = new Map<string, import("@lantern/protocol").ActionRule>();
    ruleStorage.listActionRules = async () =>
      [...storedRules.values()].sort((a, b) => a.sortOrder - b.sortOrder);
    ruleStorage.upsertActionRule = async (r) => {
      storedRules.set(r.id, r);
    };
    ruleStorage.deleteActionRule = async (id) => {
      storedRules.delete(id);
    };

    const existingFeed: Feed = {
      id: "feed-rules",
      title: "Noise Feed",
      rawUrl: "https://example.com/noise.xml",
      siteUrl: "https://example.com",
      groupId: "tech",
      etag: null,
      lastModified: null,
      lastFetchedAt: null
    };
    await ruleStorage.upsertFeed(existingFeed);

    let pollCount = 0;
    const fetcher: FeedFetcher = {
      async fetchFeed() {
        pollCount += 1;
        const xml =
          pollCount === 1
            ? `<?xml version="1.0"?><rss version="2.0"><channel><title>Noise Feed</title><item><guid>old-1</guid><title>Old Manual Article</title><link>https://example.com/old</link></item></channel></rss>`
            : `<?xml version="1.0"?><rss version="2.0"><channel><title>Noise Feed</title><item><guid>old-1</guid><title>[AD] Old Manual Article</title><link>https://example.com/old</link></item><item><guid>new-ad</guid><title>[AD] Sponsored Post</title><link>https://example.com/ad</link></item><item><guid>new-rel</guid><title>v2.1 Release Note</title><link>https://example.com/rel</link></item></channel></rss>`;
        return {
          status: 200,
          notModified: false,
          contentType: "application/xml",
          bodyBytes: new TextEncoder().encode(xml),
          etag: null,
          lastModified: null
        };
      }
    };

    const ports: LanternPorts = { storage: ruleStorage, fetcher, sync: createTestSync() };
    const { result, unmount } = renderHook(() => useLanternWorkspace({ ports }));
    await waitFor(() => expect(result.current.isHydrated).toBe(true));

    await act(async () => {
      await result.current.refreshFeed("feed-rules");
    });

    const oldId = result.current.articles.find((a) => a.guid === "old-1")!.id;
    act(() => {
      result.current.toggleStar(oldId);
    });
    expect(result.current.articles.find((a) => a.id === oldId)?.isStarred).toBe(true);

    act(() => {
      result.current.saveActionRule({
        name: "Auto archive AD",
        matchMode: "all",
        conditions: [{ field: "title", operator: "contains", value: "[AD]" }],
        actions: ["archive"]
      });
      result.current.saveActionRule({
        name: "Auto mark release read",
        matchMode: "all",
        conditions: [{ field: "title", operator: "contains", value: "Release Note" }],
        actions: ["mark_read"]
      });
    });

    await act(async () => {
      await result.current.refreshFeed("feed-rules");
    });

    const newAd = result.current.articles.find((a) => a.guid === "new-ad");
    const newRel = result.current.articles.find((a) => a.guid === "new-rel");
    const oldStill = result.current.articles.find((a) => a.id === oldId);

    expect(newAd?.isArchived).toBe(true);
    expect(newRel?.isRead).toBe(true);
    expect(oldStill?.isStarred).toBe(true);
    expect(oldStill?.isArchived).toBe(false);

    // Dry-run preview must not mutate
    const adRule = result.current.actionRules[0]!;
    const preview = result.current.previewActionRuleMatches(adRule);
    expect(preview.matchCount).toBe(2);
    expect(result.current.articles.find((a) => a.id === oldId)?.isArchived).toBe(false);

    // Explicit retroactive apply updates existing non-archived match
    let updatedCount = 0;
    act(() => {
      updatedCount = result.current.applyActionRuleRetroactively(adRule.id);
    });
    expect(updatedCount).toBe(1);
    expect(result.current.articles.find((a) => a.id === oldId)?.isArchived).toBe(true);

    unmount();
  });
});
