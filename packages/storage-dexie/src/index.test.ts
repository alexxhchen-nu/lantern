import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import type { Article, Feed, StorageAdapter } from "@lantern/protocol";
import {
  createDexieStorageAdapter,
  createMemoryStorageAdapter,
  LanternDexieDatabase
} from "./index.js";

function sampleFeed(id: string): Feed {
  return {
    id,
    title: `Feed ${id}`,
    rawUrl: `rsshub://lantern/${id}`,
    siteUrl: "https://example.com",
    groupId: null,
    etag: null,
    lastModified: null,
    lastFetchedAt: null
  };
}

function sampleArticle(id: string, feedId: string, overrides: Partial<Article> = {}): Article {
  return {
    id,
    feedId,
    guid: `guid-${id}`,
    title: "Initial title",
    url: `https://example.com/${id}`,
    author: "Alex",
    summary: "Summary",
    contentHtml: "<p>Hello</p>",
    thumbnailUrl: null,
    publishedAt: 1000,
    isRead: false,
    isStarred: false,
    ...overrides
  };
}

async function runAdapterScenarios(createAdapter: () => StorageAdapter) {
  const store = createAdapter();
  await store.upsertFeed(sampleFeed("f1"));
  await store.upsertFeed(sampleFeed("f2"));

  await store.upsertArticles([
    sampleArticle("a1", "f1"),
    sampleArticle("a2", "f2")
  ]);
  await store.markArticleRead("a1", true);
  await store.toggleArticleStar("a1", true);
  await store.toggleArticleArchive("a1", true);

  // Scenario: Re-fetching existing articles preserves read, star, and archive states while updating content
  await store.upsertArticles([
    sampleArticle("a1", "f1", {
      title: "Updated title",
      summary: "Updated summary",
      isRead: false,
      isStarred: false,
      isArchived: false
    }),
    sampleArticle("a3", "f1", { publishedAt: 2000 })
  ]);

  const f1Articles = await store.listArticles("f1");
  expect(f1Articles).toHaveLength(2);
  const a1 = f1Articles.find((a) => a.id === "a1");
  expect(a1?.title).toBe("Updated title");
  expect(a1?.isRead).toBe(true);
  expect(a1?.isStarred).toBe(true);
  expect(a1?.isArchived).toBe(true);

  const a3 = f1Articles.find((a) => a.id === "a3");
  expect(a3?.isArchived).toBe(false);

  await store.toggleArticleArchive("a1", false);
  expect((await store.listArticles("f1")).find((a) => a.id === "a1")?.isArchived).toBe(false);

  // Group CRUD & safe deletion (resets feed.groupId to null without deleting feeds or articles)
  await store.upsertGroup({ id: "g1", name: "Design & Craft", parentId: null, sortOrder: 1 });
  await store.upsertFeed({ ...sampleFeed("f2"), groupId: "g1" });
  expect((await store.listGroups()).map((g) => g.id)).toEqual(["g1"]);
  await store.deleteGroup("g1");
  expect(await store.listGroups()).toEqual([]);
  const f2AfterGroupDelete = (await store.listFeeds()).find((f) => f.id === "f2");
  expect(f2AfterGroupDelete?.groupId).toBeNull();
  expect((await store.listArticles("f2")).map((a) => a.id)).toEqual(["a2"]);

  // Scenario: Cascade feed deletion removes feed and its articles only
  await store.deleteFeed("f1");
  expect((await store.listFeeds()).map((f) => f.id)).toEqual(["f2"]);
  expect(await store.listArticles("f1")).toEqual([]);
  expect((await store.listArticles()).map((a) => a.id)).toEqual(["a2"]);

  // Snippet CRUD and deletion
  await store.upsertSnippet({ id: "s1", name: "Soft", css: "body{}", enabled: true });
  expect(await store.listSnippets()).toHaveLength(1);
  await store.deleteSnippet("s1");
  expect(await store.listSnippets()).toEqual([]);
}

describe("@lantern/storage-dexie OpenSpec scenarios", () => {
  it("exposes LanternDexieDatabase schema class", () => {
    expect(typeof LanternDexieDatabase).toBe("function");
  });

  it("Scenario: Lossless upsert, cascade feed delete, and snippet delete in MemoryStorageAdapter", async () => {
    await runAdapterScenarios(() => createMemoryStorageAdapter());
  });

  it("defaults legacy memory articles missing isArchived to false", async () => {
    const legacy = sampleArticle("legacy-1", "f1");
    delete legacy.isArchived;
    const store = createMemoryStorageAdapter({ articles: [legacy] });
    const list = await store.listArticles();
    expect(list[0]?.isArchived).toBe(false);
  });

  it(
    "Scenario: Lossless upsert, cascade feed delete, and snippet delete in DexieStorageAdapter",
    async () => {
      const db = new LanternDexieDatabase(`lantern-test-${Date.now()}`);
      try {
        await runAdapterScenarios(() => createDexieStorageAdapter(db));
      } finally {
        db.close();
      }
    },
    20_000
  );
});
