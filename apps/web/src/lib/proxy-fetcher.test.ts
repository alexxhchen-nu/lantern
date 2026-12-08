import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearProxyConfig,
  createWorkerProxyFetcher,
  PROXY_CONFIG_STORAGE_KEY,
  readProxyConfig,
  saveProxyConfig
} from "./proxy-fetcher";

function installMemoryLocalStorage() {
  const store = new Map<string, string>();
  const storage: Storage = {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (key) => store.get(key) ?? null,
    key: (index) => Array.from(store.keys())[index] ?? null,
    removeItem: (key) => {
      store.delete(key);
    },
    setItem: (key, value) => {
      store.set(key, String(value));
    }
  };
  Object.defineProperty(window, "localStorage", {
    value: storage,
    configurable: true,
    writable: true
  });
}

describe("WorkerProxyFetcher and localStorage proxy config", () => {
  beforeEach(() => {
    installMemoryLocalStorage();
    window.localStorage.removeItem(PROXY_CONFIG_STORAGE_KEY);
  });

  it("saves, reads, and clears proxy config in localStorage cleanly", () => {
    saveProxyConfig({
      proxyUrl: "https://proxy.example.workers.dev/",
      proxyToken: "local-dev-token",
      rsshubInstance: "https://rsshub.example.org/"
    });

    expect(readProxyConfig()).toEqual({
      proxyUrl: "https://proxy.example.workers.dev",
      proxyToken: "local-dev-token",
      rsshubInstance: "https://rsshub.example.org"
    });

    const cleared = clearProxyConfig();
    expect(cleared.proxyToken).toBe("");
  });

  it("expands rsshub:// at fetch time, forwards Bearer + conditional headers, and handles 200 & 304", async () => {
    const mockFetch = vi.fn<typeof fetch>(async (url, init) => {
      const headers = new Headers(init?.headers);
      expect(url).toBe(
        "https://proxy.example.workers.dev/api/fetch?url=https%3A%2F%2Frsshub.example.org%2Fsspai%2Fmatrix"
      );
      expect(headers.get("Authorization")).toBe("Bearer local-dev-token");
      if (headers.get("If-None-Match") === '"v1"') {
        return new Response(null, {
          status: 304,
          headers: { ETag: '"v1"', "Last-Modified": "Mon, 01 Jan 2024 00:00:00 GMT" }
        });
      }
      return new Response("<rss/>", {
        status: 200,
        headers: {
          "Content-Type": "application/xml; charset=utf-8",
          ETag: '"v1"'
        }
      });
    });

    const fetcher = createWorkerProxyFetcher({
      fetchImpl: mockFetch,
      getConfig: () => ({
        proxyUrl: "https://proxy.example.workers.dev",
        proxyToken: "local-dev-token",
        rsshubInstance: "https://rsshub.example.org"
      })
    });

    const res200 = await fetcher.fetchFeed({ rawUrl: "rsshub://sspai/matrix" });
    expect(res200.status).toBe(200);
    expect(res200.notModified).toBe(false);
    expect(res200.etag).toBe('"v1"');
    expect(new TextDecoder().decode(res200.bodyBytes!)).toBe("<rss/>");

    const res304 = await fetcher.fetchFeed({
      rawUrl: "rsshub://sspai/matrix",
      conditional: { etag: '"v1"' }
    });
    expect(res304.status).toBe(304);
    expect(res304.notModified).toBe(true);
    expect(res304.bodyBytes).toBeNull();
  });

  it("throws a recoverable Chinese error when proxy config is missing", async () => {
    const fetcher = createWorkerProxyFetcher({
      getConfig: () => ({
        proxyUrl: "",
        proxyToken: "",
        rsshubInstance: "https://rsshub.botgrove.me"
      })
    });

    await expect(fetcher.fetchFeed({ rawUrl: "https://example.com/feed.xml" })).rejects.toThrow(
      "请先在设置中配置同步代理地址与访问令牌"
    );
  });
});
