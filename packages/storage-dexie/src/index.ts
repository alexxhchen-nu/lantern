import Dexie, { type EntityTable } from "dexie";
import type {
  Article,
  Feed,
  Group,
  StorageAdapter,
  ThemeSnippet
} from "@lantern/protocol";

export class LanternDexieDatabase extends Dexie {
  groups!: EntityTable<Group, "id">;
  feeds!: EntityTable<Feed, "id">;
  articles!: EntityTable<Article, "id">;
  snippets!: EntityTable<ThemeSnippet, "id">;

  constructor(name = "lantern-local-db") {
    super(name);
    this.version(1).stores({
      groups: "id, parentId, sortOrder",
      feeds: "id, rawUrl, groupId",
      articles: "id, feedId, publishedAt, isRead, isStarred",
      snippets: "id, enabled"
    });
  }
}

export function createDexieStorageAdapter(
  db: LanternDexieDatabase = new LanternDexieDatabase()
): StorageAdapter {
  return {
    listGroups: () => db.groups.orderBy("sortOrder").toArray(),
    upsertGroup: async (group) => {
      await db.groups.put(group);
    },
    listFeeds: () => db.feeds.toArray(),
    upsertFeed: async (feed) => {
      await db.feeds.put(feed);
    },
    listArticles: async (feedId) => {
      if (feedId) {
        return db.articles.where("feedId").equals(feedId).reverse().sortBy("publishedAt");
      }
      return db.articles.orderBy("publishedAt").reverse().toArray();
    },
    upsertArticles: async (articles) => {
      await db.articles.bulkPut(articles);
    },
    markArticleRead: async (articleId, isRead) => {
      await db.articles.update(articleId, { isRead });
    },
    toggleArticleStar: async (articleId, isStarred) => {
      await db.articles.update(articleId, { isStarred });
    },
    listSnippets: () => db.snippets.toArray(),
    upsertSnippet: async (snippet) => {
      await db.snippets.put(snippet);
    }
  };
}

/**
 * In-memory StorageAdapter useful for zero-IndexedDB unit tests and offline previews.
 */
export function createMemoryStorageAdapter(initial?: {
  groups?: Group[];
  feeds?: Feed[];
  articles?: Article[];
  snippets?: ThemeSnippet[];
}): StorageAdapter {
  const groups = new Map<string, Group>((initial?.groups ?? []).map((g) => [g.id, g]));
  const feeds = new Map<string, Feed>((initial?.feeds ?? []).map((f) => [f.id, f]));
  const articles = new Map<string, Article>((initial?.articles ?? []).map((a) => [a.id, a]));
  const snippets = new Map<string, ThemeSnippet>(
    (initial?.snippets ?? []).map((s) => [s.id, s])
  );

  return {
    listGroups: async () =>
      [...groups.values()].sort((a, b) => a.sortOrder - b.sortOrder),
    upsertGroup: async (group) => {
      groups.set(group.id, group);
    },
    listFeeds: async () => [...feeds.values()],
    upsertFeed: async (feed) => {
      feeds.set(feed.id, feed);
    },
    listArticles: async (feedId) =>
      [...articles.values()]
        .filter((a) => (feedId ? a.feedId === feedId : true))
        .sort((a, b) => b.publishedAt - a.publishedAt),
    upsertArticles: async (items) => {
      for (const item of items) articles.set(item.id, item);
    },
    markArticleRead: async (articleId, isRead) => {
      const existing = articles.get(articleId);
      if (existing) articles.set(articleId, { ...existing, isRead });
    },
    toggleArticleStar: async (articleId, isStarred) => {
      const existing = articles.get(articleId);
      if (existing) articles.set(articleId, { ...existing, isStarred });
    },
    listSnippets: async () => [...snippets.values()],
    upsertSnippet: async (snippet) => {
      snippets.set(snippet.id, snippet);
    }
  };
}
