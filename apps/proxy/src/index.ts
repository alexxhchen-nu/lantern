import { Hono } from "hono";
import type { ProxyHealthResponse } from "@lantern/protocol";
import type { ProxyEnv } from "./env.js";
import { bearerAuthMiddleware } from "./middleware/auth.js";
import { proxyCorsMiddleware } from "./middleware/cors.js";

export function createProxyApp() {
  const app = new Hono<{ Bindings: ProxyEnv }>();

  app.use("/api/*", proxyCorsMiddleware);

  app.get("/api/health", (c) => {
    const payload: ProxyHealthResponse = { ok: true, service: "lantern-proxy" };
    return c.json(payload, 200);
  });

  app.use("/api/protected/*", bearerAuthMiddleware);
  app.get("/api/protected/ping", (c) => c.json({ ok: true, authenticated: true }, 200));

  return app;
}

const app = createProxyApp();
export default app;
