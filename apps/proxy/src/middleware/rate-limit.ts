import type { MiddlewareHandler } from "hono";
import type { ProxyEnv } from "../env.js";

const DEFAULT_MAX_REQUESTS = 60;
const DEFAULT_WINDOW_MS = 60_000;
const MAX_TRACKED_CLIENTS = 2048;

async function deriveClientKey(req: Request): Promise<string> {
  const cfIp = req.headers.get("CF-Connecting-IP")?.trim();
  if (cfIp) return `ip:${cfIp}`;

  const xff = req.headers.get("X-Forwarded-For")?.split(",")[0]?.trim();
  if (xff) return `ip:${xff}`;

  const auth = req.headers.get("Authorization")?.trim();
  if (auth) {
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(auth));
    const bytes = new Uint8Array(digest).slice(0, 8);
    let hex = "";
    for (const b of bytes) hex += b.toString(16).padStart(2, "0");
    return `tok:${hex}`;
  }

  return "anonymous";
}

/**
 * Lightweight per-client sliding-window rate limiter returning HTTP 429 + Retry-After.
 */
export function createRateLimitMiddleware(options?: {
  maxRequests?: number;
  windowMs?: number;
  nowFn?: () => number;
}): MiddlewareHandler<{ Bindings: ProxyEnv }> {
  const maxRequests = options?.maxRequests ?? DEFAULT_MAX_REQUESTS;
  const windowMs = options?.windowMs ?? DEFAULT_WINDOW_MS;
  const nowFn = options?.nowFn ?? (() => Date.now());
  const hitsByClient = new Map<string, number[]>();

  return async (c, next) => {
    const key = await deriveClientKey(c.req.raw);
    const now = nowFn();
    const cutoff = now - windowMs;

    if (hitsByClient.size >= MAX_TRACKED_CLIENTS && !hitsByClient.has(key)) {
      for (const [k, stamps] of hitsByClient.entries()) {
        if (stamps.every((t) => t <= cutoff)) {
          hitsByClient.delete(k);
        }
      }
      if (hitsByClient.size >= MAX_TRACKED_CLIENTS) {
        const oldestKey = hitsByClient.keys().next().value;
        if (oldestKey) hitsByClient.delete(oldestKey);
      }
    }

    const recent = (hitsByClient.get(key) ?? []).filter((t) => t > cutoff);
    if (recent.length >= maxRequests) {
      const oldest = recent[0] ?? now;
      const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
      c.header("Retry-After", String(retryAfterSec));
      return c.json(
        {
          ok: false,
          error: "Rate limit exceeded",
          code: "RATE_LIMITED"
        },
        429
      );
    }

    recent.push(now);
    hitsByClient.set(key, recent);
    await next();
  };
}
