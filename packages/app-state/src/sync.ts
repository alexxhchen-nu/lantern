import type {
  ActionRule,
  Article,
  Feed,
  FeedFetcher,
  StorageAdapter,
  SyncAdapter
} from "@lantern/protocol";
import {
  DEFAULT_RSSHUB_INSTANCE,
  evaluateRulesOnArticles,
  parseFeedBytes
} from "@lantern/feed-engine";

export const MAX_REFRESH_CONCURRENCY = 4;

export interface LanternSyncPorts {
  storage: StorageAdapter;
  fetcher: FeedFetcher;
  sync: SyncAdapter;
}

export interface RefreshFeedOutcome {
  feed: Feed;
  articles?: Article[];
  notModified?: boolean;
  error?: string;
}

/**
 * Executes async work across items using a bounded concurrency pool.
 */
export async function runWithConcurrency<T, R>(
  items: readonly T[],
  concurrency: number,
  worker: (item: T, index: number) => Promise<R>
): Promise<R[]> {
  if (items.length === 0) return [];
  const limit = Math.max(1, Math.min(concurrency, items.length));
  const results = new Array<R>(items.length);
  let nextIndex = 0;

  const runWorker = async () => {
    while (nextIndex < items.length) {
      const current = nextIndex;
      nextIndex += 1;
      const item = items[current]!;
      results[current] = await worker(item, current);
    }
  };

  await Promise.all(Array.from({ length: limit }, () => runWorker()));
  return results;
}

/**
 * Fetches, parses, and losslessly persists a single feed, isolating any errors
 * into a structured outcome rather than throwing.
 */
export async function refreshSingleFeed({
  feed,
  ports,
  rsshubInstance = DEFAULT_RSSHUB_INSTANCE,
  actionRules,
  now = Date.now()
}: {
  feed: Feed;
  ports: Pick<LanternSyncPorts, "storage" | "fetcher">;
  rsshubInstance?: string;
  actionRules?: readonly ActionRule[];
  now?: number;
}): Promise<RefreshFeedOutcome> {
  try {
    const response = await ports.fetcher.fetchFeed({
      rawUrl: feed.rawUrl,
      rsshubInstance,
      conditional: {
        etag: feed.etag,
        lastModified: feed.lastModified
      }
    });

    if (response.notModified || response.status === 304) {
      const updatedFeed: Feed = {
        ...feed,
        etag: response.etag ?? feed.etag,
        lastModified: response.lastModified ?? feed.lastModified,
        lastFetchedAt: now
      };
      await ports.storage.upsertFeed(updatedFeed);
      return { feed: updatedFeed, notModified: true };
    }

    if (response.status < 200 || response.status >= 300 || !response.bodyBytes) {
      return {
        feed,
        error: `订阅源抓取失败（HTTP ${response.status}）`
      };
    }

    const parsed = await parseFeedBytes({
      feedId: feed.id,
      bytes: response.bodyBytes,
      contentType: response.contentType,
      now
    });

    if (!parsed.ok) {
      return {
        feed,
        error: parsed.error
      };
    }

    const shouldAdoptParsedTitle =
      !feed.title ||
      feed.title.startsWith("RSSHub · ") ||
      feed.title === feed.rawUrl ||
      feed.title === feed.rawUrl.replace(/^https?:\/\//i, "").replace(/\/.*$/, "");

    const updatedFeed: Feed = {
      ...feed,
      title: (shouldAdoptParsedTitle && parsed.title) ? parsed.title : feed.title,
      siteUrl: feed.siteUrl ?? parsed.siteUrl,
      etag: response.etag ?? feed.etag,
      lastModified: response.lastModified ?? feed.lastModified,
      lastFetchedAt: now
    };

    const rules = actionRules ?? (await ports.storage.listActionRules());
    const triagedArticles = evaluateRulesOnArticles(
      parsed.articles,
      rules,
      updatedFeed.groupId
    );

    await ports.storage.upsertFeed(updatedFeed);
    await ports.storage.upsertArticles(triagedArticles);
    const mergedArticles = await ports.storage.listArticles(feed.id);

    return {
      feed: updatedFeed,
      articles: mergedArticles
    };
  } catch (err) {
    return {
      feed,
      error: err instanceof Error ? err.message : String(err)
    };
  }
}
