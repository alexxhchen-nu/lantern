import { describe, expect, it } from "vitest";
import { createMemoryStorageAdapter, LanternDexieDatabase } from "./index.js";

describe("@lantern/storage-dexie", () => {
  it("exposes LanternDexieDatabase schema class", () => {
    expect(typeof LanternDexieDatabase).toBe("function");
  });

  it("supports StorageAdapter CRUD operations in memory", async () => {
    const store = createMemoryStorageAdapter();
    await store.upsertFeed({
      id: "f1",
      title: "Lantern Notes",
      rawUrl: "rsshub://lantern/notes",
      siteUrl: "https://example.com",
      groupId: null,
      etag: null,
      lastModified: null,
      lastFetchedAt: null
    });
    await store.upsertArticles([
      {
        id: "a1",
        feedId: "f1",
        guid: "g1",
        title: "First article",
        url: "https://example.com/1",
        author: "Alex",
        summary: "Summary",
        contentHtml: "<p>Hello</p>",
        thumbnailUrl: null,
        publishedAt: 1000,
        isRead: false,
        isStarred: false
      }
    ]);
    await store.markArticleRead("a1", true);
    await store.toggleArticleStar("a1", true);

    const items = await store.listArticles("f1");
    expect(items).toHaveLength(1);
    expect(items[0]?.isRead).toBe(true);
    expect(items[0]?.isStarred).toBe(true);
  });
});
