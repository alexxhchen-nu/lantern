import type { Context } from "hono";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import type { ProxyEnv } from "../env.js";
import {
  DEFAULT_FETCH_TIMEOUT_MS,
  MAX_REDIRECTS,
  MAX_RESPONSE_BYTES,
  readBoundedBytes,
  validateTargetUrl
} from "../middleware/ssrf.js";

export const DEFAULT_TRUSTED_RSSHUB_HOST = "rsshub.botgrove.me";

const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);

function redactSecret(message: string, secret: string): string {
  if (!secret) return message;
  return message.split(secret).join("[REDACTED]");
}

function buildOutboundUrl(
  target: URL,
  trustedHost: string,
  rsshubAccessKey: string
): URL {
  const outbound = new URL(target.toString());
  if (rsshubAccessKey && outbound.hostname.toLowerCase() === trustedHost) {
    outbound.searchParams.set("key", rsshubAccessKey);
  }
  return outbound;
}

export function createFetchRouteHandler(options?: {
  fetchFn?: typeof fetch;
  timeoutMs?: number;
  maxBytes?: number;
}) {
  const fetchFn = options?.fetchFn ?? fetch;
  const timeoutMs = options?.timeoutMs ?? DEFAULT_FETCH_TIMEOUT_MS;
  const maxBytes = options?.maxBytes ?? MAX_RESPONSE_BYTES;

  return async (c: Context<{ Bindings: ProxyEnv }>) => {
    const rawUrl = c.req.query("url")?.trim();
    if (!rawUrl) {
      return c.json({ ok: false, error: "Missing required query parameter: url", code: "BAD_REQUEST" }, 400);
    }

    const initialCheck = validateTargetUrl(rawUrl);
    if (!initialCheck.ok) {
      return c.json(
        {
          ok: false,
          error: initialCheck.error,
          code: initialCheck.status === 403 ? "SSRF_BLOCKED" : "BAD_REQUEST"
        },
        initialCheck.status
      );
    }

    const trustedHost = (c.env?.RSSHUB_TRUSTED_HOST ?? DEFAULT_TRUSTED_RSSHUB_HOST)
      .trim()
      .toLowerCase();
    const rsshubAccessKey = c.env?.RSSHUB_ACCESS_KEY?.trim() ?? "";

    const upstreamHeaders = new Headers({
      Accept: "application/rss+xml, application/atom+xml, application/feed+json, application/xml, text/xml;q=0.9, */*;q=0.8",
      "User-Agent": "Lantern-RSS/1.0"
    });

    const ifNoneMatch = c.req.header("If-None-Match");
    if (ifNoneMatch) upstreamHeaders.set("If-None-Match", ifNoneMatch);
    const ifModifiedSince = c.req.header("If-Modified-Since");
    if (ifModifiedSince) upstreamHeaders.set("If-Modified-Since", ifModifiedSince);

    let currentUrl = initialCheck.url;

    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      const outbound = buildOutboundUrl(currentUrl, trustedHost, rsshubAccessKey);
      let upstreamResponse: Response;

      try {
        upstreamResponse = await fetchFn(outbound.toString(), {
          method: "GET",
          headers: upstreamHeaders,
          redirect: "manual",
          signal: AbortSignal.timeout(timeoutMs)
        });
      } catch (err) {
        const isTimeout =
          err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError");
        const rawMessage = err instanceof Error ? err.message : "Upstream request failed";
        return c.json(
          {
            ok: false,
            error: redactSecret(rawMessage, rsshubAccessKey),
            code: isTimeout ? "UPSTREAM_TIMEOUT" : "UPSTREAM_ERROR"
          },
          isTimeout ? 504 : 502
        );
      }

      if (REDIRECT_STATUSES.has(upstreamResponse.status)) {
        const location = upstreamResponse.headers.get("Location");
        await upstreamResponse.body?.cancel();
        if (!location) {
          return c.json(
            { ok: false, error: "Upstream redirect missing Location header", code: "UPSTREAM_ERROR" },
            502
          );
        }
        if (hop === MAX_REDIRECTS) {
          return c.json(
            { ok: false, error: "Too many upstream redirects", code: "TOO_MANY_REDIRECTS" },
            502
          );
        }

        let resolvedRedirect: URL;
        try {
          resolvedRedirect = new URL(location, currentUrl);
        } catch {
          return c.json(
            { ok: false, error: "Malformed redirect Location URL", code: "UPSTREAM_ERROR" },
            502
          );
        }

        const hopCheck = validateTargetUrl(resolvedRedirect.toString());
        if (!hopCheck.ok) {
          return c.json(
            {
              ok: false,
              error: "Redirect target blocked by SSRF policy",
              code: "SSRF_BLOCKED"
            },
            403
          );
        }

        currentUrl = hopCheck.url;
        continue;
      }

      const etag = upstreamResponse.headers.get("ETag");
      const lastModified = upstreamResponse.headers.get("Last-Modified");
      if (etag) c.header("ETag", etag);
      if (lastModified) c.header("Last-Modified", lastModified);

      if (upstreamResponse.status === 304) {
        await upstreamResponse.body?.cancel();
        return c.body(null, 304);
      }

      const contentType = upstreamResponse.headers.get("Content-Type");
      if (contentType) c.header("Content-Type", contentType);

      const bodyResult = await readBoundedBytes(upstreamResponse, maxBytes);
      if (!bodyResult.ok) {
        return c.json(
          { ok: false, error: bodyResult.error, code: "PAYLOAD_TOO_LARGE" },
          413
        );
      }

      const exactBuffer = bodyResult.bytes.buffer.slice(
        bodyResult.bytes.byteOffset,
        bodyResult.bytes.byteOffset + bodyResult.bytes.byteLength
      ) as ArrayBuffer;

      return c.body(exactBuffer, upstreamResponse.status as ContentfulStatusCode);
    }

    return c.json({ ok: false, error: "Too many upstream redirects", code: "TOO_MANY_REDIRECTS" }, 502);
  };
}
