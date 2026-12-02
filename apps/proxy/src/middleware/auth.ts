import type { MiddlewareHandler } from "hono";
import type { ProxyEnv } from "../env.js";

/**
 * Constant-time string comparison using SHA-256 digests so both inputs
 * always compare across a fixed 32-byte digest with zero length leak.
 */
async function timingSafeEquals(a: string, b: string): Promise<boolean> {
  const encoder = new TextEncoder();
  const [hashA, hashB] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(a)),
    crypto.subtle.digest("SHA-256", encoder.encode(b))
  ]);
  const bytesA = new Uint8Array(hashA);
  const bytesB = new Uint8Array(hashB);
  let diff = 0;
  for (let i = 0; i < bytesA.length; i++) {
    diff |= (bytesA[i] ?? 0) ^ (bytesB[i] ?? 0);
  }
  return diff === 0;
}

export const bearerAuthMiddleware: MiddlewareHandler<{ Bindings: ProxyEnv }> =
  async (c, next) => {
    const expected = c.env?.PROXY_ACCESS_TOKEN;
    if (!expected) {
      return c.json({ ok: false, error: "Proxy token not configured" }, 401);
    }

    const header = c.req.header("Authorization") ?? "";
    if (!header.startsWith("Bearer ")) {
      return c.json({ ok: false, error: "Unauthorized" }, 401);
    }

    const supplied = header.slice("Bearer ".length).trim();
    if (!supplied || !(await timingSafeEquals(supplied, expected))) {
      return c.json({ ok: false, error: "Unauthorized" }, 401);
    }

    await next();
  };
