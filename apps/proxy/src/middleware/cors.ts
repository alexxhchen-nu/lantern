import { cors } from "hono/cors";
import type { MiddlewareHandler } from "hono";
import type { ProxyEnv } from "../env.js";

export const proxyCorsMiddleware: MiddlewareHandler<{ Bindings: ProxyEnv }> =
  async (c, next) => {
    const raw = c.env?.ALLOWED_ORIGINS ?? "http://localhost:5173";
    const allowed = raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const handler = cors({
      origin: (origin) => (allowed.includes(origin) ? origin : ""),
      allowMethods: ["GET", "POST", "OPTIONS"],
      allowHeaders: ["Authorization", "Content-Type", "If-None-Match", "If-Modified-Since"],
      exposeHeaders: ["ETag", "Last-Modified", "Content-Type", "Retry-After"],
      maxAge: 600
    });

    return handler(c, next);
  };
