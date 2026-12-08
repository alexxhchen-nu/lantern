import type { FeedFetcher, FetchFeedRequest, FetchFeedResponse } from "@lantern/protocol";
import { DEFAULT_RSSHUB_INSTANCE, resolveFeedUrl } from "@lantern/app-state";

export interface ProxyConfig {
  proxyUrl: string;
  proxyToken: string;
  rsshubInstance: string;
}

export const PROXY_CONFIG_STORAGE_KEY = "lantern.proxy.config.v1";

function readEnvDefaults(): { proxyUrl: string; rsshubInstance: string } {
  const metaEnv =
    (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};
  return {
    proxyUrl: (metaEnv.VITE_PROXY_URL ?? "").trim().replace(/\/+$/, ""),
    rsshubInstance:
      (metaEnv.VITE_RSSHUB_INSTANCE ?? "").trim().replace(/\/+$/, "") ||
      DEFAULT_RSSHUB_INSTANCE
  };
}

export function readProxyConfig(): ProxyConfig {
  const defaults = readEnvDefaults();
  if (typeof window === "undefined") {
    return {
      proxyUrl: defaults.proxyUrl,
      proxyToken: "",
      rsshubInstance: defaults.rsshubInstance
    };
  }

  try {
    const raw = window.localStorage.getItem(PROXY_CONFIG_STORAGE_KEY);
    if (!raw) {
      return {
        proxyUrl: defaults.proxyUrl,
        proxyToken: "",
        rsshubInstance: defaults.rsshubInstance
      };
    }
    const parsed = JSON.parse(raw) as Partial<ProxyConfig>;
    return {
      proxyUrl: (parsed.proxyUrl ?? defaults.proxyUrl).trim().replace(/\/+$/, ""),
      proxyToken: (parsed.proxyToken ?? "").trim(),
      rsshubInstance:
        (parsed.rsshubInstance ?? defaults.rsshubInstance).trim().replace(/\/+$/, "") ||
        DEFAULT_RSSHUB_INSTANCE
    };
  } catch {
    return {
      proxyUrl: defaults.proxyUrl,
      proxyToken: "",
      rsshubInstance: defaults.rsshubInstance
    };
  }
}

export function saveProxyConfig(config: ProxyConfig): ProxyConfig {
  const normalized: ProxyConfig = {
    proxyUrl: config.proxyUrl.trim().replace(/\/+$/, ""),
    proxyToken: config.proxyToken.trim(),
    rsshubInstance:
      config.rsshubInstance.trim().replace(/\/+$/, "") || DEFAULT_RSSHUB_INSTANCE
  };
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(PROXY_CONFIG_STORAGE_KEY, JSON.stringify(normalized));
    } catch {
      // Ignore quota / private-browsing storage errors cleanly
    }
  }
  return normalized;
}

export function clearProxyConfig(): ProxyConfig {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(PROXY_CONFIG_STORAGE_KEY);
    } catch {
      // Ignore storage access errors
    }
  }
  return readProxyConfig();
}

export function createWorkerProxyFetcher(options?: {
  getConfig?: () => ProxyConfig;
  fetchImpl?: typeof fetch;
}): FeedFetcher {
  const getConfig = options?.getConfig ?? readProxyConfig;
  const fetchImpl = options?.fetchImpl ?? fetch;

  return {
    async fetchFeed(req: FetchFeedRequest): Promise<FetchFeedResponse> {
      const config = getConfig();
      const proxyUrl = config.proxyUrl.trim().replace(/\/+$/, "");
      const proxyToken = config.proxyToken.trim();
      const rsshubInstance =
        (req.rsshubInstance || config.rsshubInstance || DEFAULT_RSSHUB_INSTANCE).trim();

      if (!proxyUrl || !proxyToken) {
        throw new Error("请先在设置中配置同步代理地址与访问令牌");
      }

      const targetUrl = resolveFeedUrl(req.rawUrl, rsshubInstance);
      const endpoint = `${proxyUrl}/api/fetch?url=${encodeURIComponent(targetUrl)}`;

      const headers: Record<string, string> = {
        Authorization: `Bearer ${proxyToken}`
      };
      if (req.conditional?.etag) {
        headers["If-None-Match"] = req.conditional.etag;
      }
      if (req.conditional?.lastModified) {
        headers["If-Modified-Since"] = req.conditional.lastModified;
      }

      const res = await fetchImpl(endpoint, { method: "GET", headers });
      const etag = res.headers.get("ETag");
      const lastModified = res.headers.get("Last-Modified");
      const contentType = res.headers.get("Content-Type");

      if (res.status === 304) {
        return {
          status: 304,
          notModified: true,
          contentType,
          bodyBytes: null,
          etag,
          lastModified
        };
      }

      if (!res.ok) {
        let message = `代理请求失败（HTTP ${res.status}）`;
        try {
          const errJson = (await res.json()) as { error?: string };
          if (errJson?.error) {
            message = `代理请求失败（HTTP ${res.status}）：${errJson.error}`;
          }
        } catch {
          // Keep status fallback message
        }
        throw new Error(message);
      }

      const buffer = await res.arrayBuffer();
      return {
        status: res.status,
        notModified: false,
        contentType,
        bodyBytes: new Uint8Array(buffer),
        etag,
        lastModified
      };
    }
  };
}
