import { Hono } from "hono";
import type { ProxyHealthResponse } from "@lantern/protocol";
import type { ProxyEnv } from "./env.js";
import { bearerAuthMiddleware } from "./middleware/auth.js";
import { proxyCorsMiddleware } from "./middleware/cors.js";
import { createRateLimitMiddleware } from "./middleware/rate-limit.js";
import { createFetchRouteHandler } from "./routes/fetch.js";

export interface CreateProxyAppOptions {
  fetchFn?: typeof fetch;
  timeoutMs?: number;
  maxBytes?: number;
  rateLimit?: {
    maxRequests?: number;
    windowMs?: number;
    nowFn?: () => number;
  };
}

export function createProxyApp(options?: CreateProxyAppOptions) {
  const app = new Hono<{ Bindings: ProxyEnv }>();

  app.use("/api/*", proxyCorsMiddleware);

  app.get("/api/health", (c) => {
    const payload: ProxyHealthResponse = { ok: true, service: "lantern-proxy" };
    return c.json(payload, 200);
  });

  app.use("/api/protected/*", bearerAuthMiddleware);
  app.get("/api/protected/ping", (c) => c.json({ ok: true, authenticated: true }, 200));

  app.use("/api/fetch", bearerAuthMiddleware, createRateLimitMiddleware(options?.rateLimit));
  app.get(
    "/api/fetch",
    createFetchRouteHandler({
      fetchFn: options?.fetchFn,
      timeoutMs: options?.timeoutMs,
      maxBytes: options?.maxBytes
    })
  );

  return app;
}

const app = createProxyApp();
export default app;
