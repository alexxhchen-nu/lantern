import { describe, expect, it, vi } from "vitest";
import { createProxyApp } from "./index.js";

describe("@lantern/proxy OpenSpec scenarios", () => {
  const baseEnv = {
    ALLOWED_ORIGINS: "http://localhost:5173,https://lantern.example.com",
    PROXY_ACCESS_TOKEN: "test-secret-token-value",
    RSSHUB_ACCESS_KEY: "test-rsshub-access-key-only"
  };

  it("Scenario: Health check returns ok JSON without auth", async () => {
    const app = createProxyApp();
    const res = await app.request("/api/health", { method: "GET" }, baseEnv);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("application/json");
    expect(await res.json()).toEqual({ ok: true, service: "lantern-proxy" });
  });

  it("Scenario: Missing or invalid token is rejected with 401 on protected routes and /api/fetch", async () => {
    const mockFetch = vi.fn<typeof fetch>();
    const app = createProxyApp({ fetchFn: mockFetch });

    const resMissing = await app.request("/api/protected/ping", { method: "GET" }, baseEnv);
    expect(resMissing.status).toBe(401);

    const resWrong = await app.request(
      "/api/protected/ping",
      {
        method: "GET",
        headers: { Authorization: "Bearer wrong-token" }
      },
      baseEnv
    );
    expect(resWrong.status).toBe(401);

    const fetchUnauth = await app.request(
      "/api/fetch?url=https%3A%2F%2Fexample.com%2Ffeed.xml",
      { method: "GET" },
      baseEnv
    );
    expect(fetchUnauth.status).toBe(401);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("Scenario: Valid Bearer token passes constant-time auth middleware", async () => {
    const app = createProxyApp();
    const res = await app.request(
      "/api/protected/ping",
      {
        method: "GET",
        headers: { Authorization: "Bearer test-secret-token-value" }
      },
      baseEnv
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, authenticated: true });
  });

  it("Scenario: Preflight CORS request succeeds and exposes conditional cache headers", async () => {
    const app = createProxyApp();
    const res = await app.request(
      "/api/fetch",
      {
        method: "OPTIONS",
        headers: {
          Origin: "http://localhost:5173",
          "Access-Control-Request-Method": "GET",
          "Access-Control-Request-Headers": "Authorization, If-None-Match"
        }
      },
      baseEnv
    );
    expect(res.status).toBe(204);
    expect(res.headers.get("access-control-allow-origin")).toBe("http://localhost:5173");
    expect(res.headers.get("access-control-allow-headers")).toContain("Authorization");
    const exposed = res.headers.get("access-control-expose-headers") ?? "";
    expect(exposed).toContain("ETag");
    expect(exposed).toContain("Last-Modified");
  });

  it("Scenario: Valid /api/fetch returns upstream feed bytes and cache headers", async () => {
    const rssBytes = new TextEncoder().encode("<rss><channel><title>Example</title></channel></rss>");
    const mockFetch = vi.fn<typeof fetch>(async () => {
      return new Response(rssBytes, {
        status: 200,
        headers: {
          "Content-Type": "application/rss+xml; charset=utf-8",
          ETag: '"etag-123"',
          "Last-Modified": "Mon, 01 Jan 2024 00:00:00 GMT"
        }
      });
    });

    const app = createProxyApp({ fetchFn: mockFetch });
    const res = await app.request(
      "/api/fetch?url=https%3A%2F%2Fexample.com%2Ffeed.xml",
      {
        method: "GET",
        headers: {
          Origin: "http://localhost:5173",
          Authorization: "Bearer test-secret-token-value"
        }
      },
      baseEnv
    );

    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("application/rss+xml");
    expect(res.headers.get("etag")).toBe('"etag-123"');
    expect(res.headers.get("last-modified")).toBe("Mon, 01 Jan 2024 00:00:00 GMT");
    expect(await res.text()).toContain("<title>Example</title>");
  });

  it("Scenario: Missing or non-http target url returns HTTP 400", async () => {
    const app = createProxyApp({ fetchFn: vi.fn<typeof fetch>() });
    const missing = await app.request(
      "/api/fetch",
      { headers: { Authorization: "Bearer test-secret-token-value" } },
      baseEnv
    );
    expect(missing.status).toBe(400);

    const ftp = await app.request(
      "/api/fetch?url=ftp%3A%2F%2Fexample.com%2Ffeed.xml",
      { headers: { Authorization: "Bearer test-secret-token-value" } },
      baseEnv
    );
    expect(ftp.status).toBe(400);
  });

  it("Scenario: Direct requests to loopback, private, metadata, IPv6-mapped, and .local hosts return HTTP 403", async () => {
    const mockFetch = vi.fn<typeof fetch>();
    const app = createProxyApp({ fetchFn: mockFetch });

    const blockedUrls = [
      "http://127.0.0.1:8787/secret",
      "http://169.254.169.254/latest/meta-data",
      "http://192.168.1.1/feed",
      "http://10.0.0.1/feed",
      "http://[::1]/feed",
      "http://[::ffff:127.0.0.1]/feed",
      "http://nas.local/rss",
      "http://metadata.internal/rss"
    ];

    for (const target of blockedUrls) {
      const res = await app.request(
        `/api/fetch?url=${encodeURIComponent(target)}`,
        { headers: { Authorization: "Bearer test-secret-token-value" } },
        baseEnv
      );
      expect(res.status).toBe(403);
    }

    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("Scenario: Redirect from public URL to private network is blocked with HTTP 403", async () => {
    const calls: string[] = [];
    const mockFetch = vi.fn<typeof fetch>(async (input) => {
      const url = typeof input === "string" ? input : input.toString();
      calls.push(url);
      return new Response(null, {
        status: 302,
        headers: { Location: "http://127.0.0.1/internal" }
      });
    });

    const app = createProxyApp({ fetchFn: mockFetch });
    const res = await app.request(
      "/api/fetch?url=https%3A%2F%2Fpublic.example%2Ffeed",
      { headers: { Authorization: "Bearer test-secret-token-value" } },
      baseEnv
    );

    expect(res.status).toBe(403);
    expect(calls).toEqual(["https://public.example/feed"]);
  });

  it("Scenario: Conditional GET forwards If-None-Match and passes through HTTP 304 empty body", async () => {
    let seenIfNoneMatch: string | null = null;
    const mockFetch = vi.fn<typeof fetch>(async (_input, init) => {
      seenIfNoneMatch = new Headers(init?.headers).get("If-None-Match");
      return new Response(null, {
        status: 304,
        headers: {
          ETag: '"v2"',
          "Last-Modified": "Tue, 02 Jan 2024 00:00:00 GMT"
        }
      });
    });

    const app = createProxyApp({ fetchFn: mockFetch });
    const res = await app.request(
      "/api/fetch?url=https%3A%2F%2Fexample.com%2Ffeed.xml",
      {
        headers: {
          Authorization: "Bearer test-secret-token-value",
          "If-None-Match": '"v1"'
        }
      },
      baseEnv
    );

    expect(seenIfNoneMatch).toBe('"v1"');
    expect(res.status).toBe(304);
    expect(res.headers.get("etag")).toBe('"v2"');
    expect(res.headers.get("last-modified")).toBe("Tue, 02 Jan 2024 00:00:00 GMT");
    expect((await res.arrayBuffer()).byteLength).toBe(0);
  });

  it("Scenario: RSSHUB_ACCESS_KEY is injected only for trusted RSSHub host and isolated across redirects", async () => {
    const requestedUrls: string[] = [];
    const mockFetch = vi.fn<typeof fetch>(async (input) => {
      const url = typeof input === "string" ? input : input.toString();
      requestedUrls.push(url);

      if (url.startsWith("https://rsshub.botgrove.me/redirect-out")) {
        return new Response(null, {
          status: 302,
          headers: { Location: "https://thirdparty.example/feed.xml" }
        });
      }

      return new Response("<rss/>", {
        status: 200,
        headers: { "Content-Type": "application/xml" }
      });
    });

    const app = createProxyApp({ fetchFn: mockFetch });

    // Trusted host receives server key
    const trustedRes = await app.request(
      "/api/fetch?url=https%3A%2F%2Frsshub.botgrove.me%2Fsspai%2Fmatrix",
      { headers: { Authorization: "Bearer test-secret-token-value" } },
      baseEnv
    );
    expect(trustedRes.status).toBe(200);
    expect(requestedUrls[0]).toContain("key=test-rsshub-access-key-only");
    expect(await trustedRes.text()).not.toContain("test-rsshub-access-key-only");

    // Third-party host never receives key
    const thirdPartyRes = await app.request(
      "/api/fetch?url=https%3A%2F%2Fexample.com%2Frss.xml",
      { headers: { Authorization: "Bearer test-secret-token-value" } },
      baseEnv
    );
    expect(thirdPartyRes.status).toBe(200);
    expect(requestedUrls[1]).toBe("https://example.com/rss.xml");

    // Redirect from trusted RSSHub host to external host never leaks key
    await app.request(
      "/api/fetch?url=https%3A%2F%2Frsshub.botgrove.me%2Fredirect-out",
      { headers: { Authorization: "Bearer test-secret-token-value" } },
      baseEnv
    );
    expect(requestedUrls[3]).toBe("https://thirdparty.example/feed.xml");
  });

  it("Scenario: Oversized upstream body is aborted and returns HTTP 413", async () => {
    const mockFetch = vi.fn<typeof fetch>(async () => {
      return new Response(new Uint8Array(2048), {
        status: 200,
        headers: { "Content-Type": "application/xml" }
      });
    });

    const app = createProxyApp({ fetchFn: mockFetch, maxBytes: 1024 });
    const res = await app.request(
      "/api/fetch?url=https%3A%2F%2Fexample.com%2Fhuge.xml",
      { headers: { Authorization: "Bearer test-secret-token-value" } },
      baseEnv
    );
    expect(res.status).toBe(413);
  });

  it("Scenario: Burst /api/fetch requests beyond limit receive HTTP 429 with Retry-After", async () => {
    const mockFetch = vi.fn<typeof fetch>(async () => new Response("<rss/>", { status: 200 }));
    const app = createProxyApp({
      fetchFn: mockFetch,
      rateLimit: { maxRequests: 2, windowMs: 60_000, nowFn: () => 1_700_000_000_000 }
    });

    const reqInit = {
      headers: {
        Authorization: "Bearer test-secret-token-value",
        "CF-Connecting-IP": "203.0.113.10"
      }
    };

    expect((await app.request("/api/fetch?url=https%3A%2F%2Fexample.com%2F1.xml", reqInit, baseEnv)).status).toBe(200);
    expect((await app.request("/api/fetch?url=https%3A%2F%2Fexample.com%2F2.xml", reqInit, baseEnv)).status).toBe(200);

    const limited = await app.request("/api/fetch?url=https%3A%2F%2Fexample.com%2F3.xml", reqInit, baseEnv);
    expect(limited.status).toBe(429);
    expect(Number(limited.headers.get("retry-after"))).toBeGreaterThanOrEqual(1);
    const json = (await limited.json()) as { ok: boolean; error: string };
    expect(json.ok).toBe(false);
  });
});
