import type { FeedFetcher, SyncAdapter } from "@lantern/protocol";
import type { LanternPorts } from "@lantern/app-state";
import { createDexieStorageAdapter, createMemoryStorageAdapter } from "@lantern/storage-dexie";
import { createWorkerProxyFetcher } from "./lib/proxy-fetcher";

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

export function createWebPorts(options?: {
  useMemoryStore?: boolean;
  useMockFetcher?: boolean;
  fetcher?: FeedFetcher;
}): LanternPorts {
  const shouldMockFetcher =
    options?.useMockFetcher ?? options?.useMemoryStore ?? false;

  return {
    storage: options?.useMemoryStore
      ? createMemoryStorageAdapter()
      : createDexieStorageAdapter(),
    fetcher: options?.fetcher ?? (shouldMockFetcher ? createMockFetcher() : createWorkerProxyFetcher()),
    sync: createLocalSyncAdapter()
  };
}
