import Dexie, { type EntityTable } from "dexie";
import type {
  ActionRule,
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
  actionRules!: EntityTable<ActionRule, "id">;

  constructor(name = "lantern-local-db") {
    super(name);
    this.version(1).stores({
      groups: "id, parentId, sortOrder",
      feeds: "id, rawUrl, groupId",
      articles: "id, feedId, publishedAt, isRead, isStarred",
      snippets: "id, enabled"
    });
    this.version(2)
      .stores({
        groups: "id, parentId, sortOrder",
        feeds: "id, rawUrl, groupId",
        articles: "id, feedId, publishedAt, isRead, isStarred, isArchived",
        snippets: "id, enabled"
      })
      .upgrade((tx) =>
        tx
          .table("articles")
          .toCollection()
          .modify((article: Article) => {
            if (typeof article.isArchived !== "boolean") {
              article.isArchived = false;
            }
          })
      );
    this.version(3).stores({
      groups: "id, parentId, sortOrder",
      feeds: "id, rawUrl, groupId",
      articles: "id, feedId, publishedAt, isRead, isStarred, isArchived",
      snippets: "id, enabled",
      actionRules: "id, enabled, sortOrder"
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
    deleteGroup: async (groupId) => {
      await db.transaction("rw", db.groups, db.feeds, async () => {
        await db.groups.delete(groupId);
        await db.feeds.where("groupId").equals(groupId).modify({ groupId: null });
      });
    },
    listFeeds: () => db.feeds.toArray(),
    upsertFeed: async (feed) => {
      await db.feeds.put(feed);
    },
    deleteFeed: async (feedId) => {
      await db.transaction("rw", db.feeds, db.articles, async () => {
        await db.feeds.delete(feedId);
        await db.articles.where("feedId").equals(feedId).delete();
      });
    },
    listArticles: async (feedId) => {
      const rows = feedId
        ? await db.articles.where("feedId").equals(feedId).reverse().sortBy("publishedAt")
        : await db.articles.orderBy("publishedAt").reverse().toArray();
      return rows.map((row) => ({ ...row, isArchived: Boolean(row.isArchived) }));
    },
    upsertArticles: async (articles) => {
      if (articles.length === 0) return;
      await db.transaction("rw", db.articles, async () => {
        const existing = await db.articles.bulkGet(articles.map((a) => a.id));
        const merged = articles.map((incoming, i) => {
          const prev = existing[i];
          if (!prev) {
            return {
              ...incoming,
              isArchived: Boolean(incoming.isArchived)
            };
          }
          return {
            ...incoming,
            isRead: prev.isRead,
            isStarred: prev.isStarred,
            isArchived: Boolean(prev.isArchived)
          };
        });
        await db.articles.bulkPut(merged);
      });
    },
    markArticleRead: async (articleId, isRead) => {
      await db.articles.update(articleId, { isRead });
    },
    toggleArticleStar: async (articleId, isStarred) => {
      await db.articles.update(articleId, { isStarred });
    },
    toggleArticleArchive: async (articleId, isArchived) => {
      await db.articles.update(articleId, { isArchived });
    },
    listSnippets: () => db.snippets.toArray(),
    upsertSnippet: async (snippet) => {
      await db.snippets.put(snippet);
    },
    deleteSnippet: async (snippetId) => {
      await db.snippets.delete(snippetId);
    },
    listActionRules: () => db.actionRules.orderBy("sortOrder").toArray(),
    upsertActionRule: async (rule) => {
      await db.actionRules.put(rule);
    },
    deleteActionRule: async (ruleId) => {
      await db.actionRules.delete(ruleId);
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
  actionRules?: ActionRule[];
}): StorageAdapter {
  const groups = new Map<string, Group>((initial?.groups ?? []).map((g) => [g.id, g]));
  const feeds = new Map<string, Feed>((initial?.feeds ?? []).map((f) => [f.id, f]));
  const articles = new Map<string, Article>((initial?.articles ?? []).map((a) => [a.id, a]));
  const snippets = new Map<string, ThemeSnippet>(
    (initial?.snippets ?? []).map((s) => [s.id, s])
  );
  const actionRules = new Map<string, ActionRule>(
    (initial?.actionRules ?? []).map((r) => [r.id, r])
  );

  return {
    listGroups: async () =>
      [...groups.values()].sort((a, b) => a.sortOrder - b.sortOrder),
    upsertGroup: async (group) => {
      groups.set(group.id, group);
    },
    deleteGroup: async (groupId) => {
      groups.delete(groupId);
      for (const [feedId, feed] of feeds.entries()) {
        if (feed.groupId === groupId) {
          feeds.set(feedId, { ...feed, groupId: null });
        }
      }
    },
    listFeeds: async () => [...feeds.values()],
    upsertFeed: async (feed) => {
      feeds.set(feed.id, feed);
    },
    deleteFeed: async (feedId) => {
      feeds.delete(feedId);
      for (const [articleId, article] of articles.entries()) {
        if (article.feedId === feedId) {
          articles.delete(articleId);
        }
      }
    },
    listArticles: async (feedId) =>
      [...articles.values()]
        .filter((a) => (feedId ? a.feedId === feedId : true))
        .sort((a, b) => b.publishedAt - a.publishedAt)
        .map((a) => ({ ...a, isArchived: Boolean(a.isArchived) })),
    upsertArticles: async (items) => {
      for (const item of items) {
        const existing = articles.get(item.id);
        articles.set(
          item.id,
          existing
            ? {
                ...item,
                isRead: existing.isRead,
                isStarred: existing.isStarred,
                isArchived: Boolean(existing.isArchived)
              }
            : {
                ...item,
                isArchived: Boolean(item.isArchived)
              }
        );
      }
    },
    markArticleRead: async (articleId, isRead) => {
      const existing = articles.get(articleId);
      if (existing) articles.set(articleId, { ...existing, isRead });
    },
    toggleArticleStar: async (articleId, isStarred) => {
      const existing = articles.get(articleId);
      if (existing) articles.set(articleId, { ...existing, isStarred });
    },
    toggleArticleArchive: async (articleId, isArchived) => {
      const existing = articles.get(articleId);
      if (existing) articles.set(articleId, { ...existing, isArchived });
    },
    listSnippets: async () => [...snippets.values()],
    upsertSnippet: async (snippet) => {
      snippets.set(snippet.id, snippet);
    },
    deleteSnippet: async (snippetId) => {
      snippets.delete(snippetId);
    },
    listActionRules: async () =>
      [...actionRules.values()].sort((a, b) => a.sortOrder - b.sortOrder),
    upsertActionRule: async (rule) => {
      actionRules.set(rule.id, rule);
    },
    deleteActionRule: async (ruleId) => {
      actionRules.delete(ruleId);
    }
  };
}
