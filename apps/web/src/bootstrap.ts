import type { FeedFetcher, SyncAdapter } from "@lantern/protocol";
import type { LanternPorts } from "@lantern/app-state";
import { createDexieStorageAdapter, createMemoryStorageAdapter } from "@lantern/storage-dexie";

export function createMockFetcher(): FeedFetcher {
  return {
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
}

export function createLocalSyncAdapter(): SyncAdapter {
  return {
    kind: "local",
    async syncNow() {
      return { syncedAt: Date.now() };
    }
  };
}

export function createWebPorts(options?: { useMemoryStore?: boolean }): LanternPorts {
  return {
    storage: options?.useMemoryStore
      ? createMemoryStorageAdapter()
      : createDexieStorageAdapter(),
    fetcher: createMockFetcher(),
    sync: createLocalSyncAdapter()
  };
}
