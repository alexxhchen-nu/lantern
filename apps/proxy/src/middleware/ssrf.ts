export const MAX_REDIRECTS = 5;
export const MAX_RESPONSE_BYTES = 5 * 1024 * 1024;
export const DEFAULT_FETCH_TIMEOUT_MS = 15_000;

function parseIpv4Octets(host: string): [number, number, number, number] | null {
  const parts = host.split(".");
  if (parts.length !== 4) return null;
  const nums: number[] = [];
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    const val = Number(part);
    if (val < 0 || val > 255) return null;
    nums.push(val);
  }
  return [nums[0]!, nums[1]!, nums[2]!, nums[3]!];
}

function isBlockedIpv4(octets: [number, number, number, number]): boolean {
  const [a, b] = octets;
  if (a === 0) return true; // 0.0.0.0/8 ("this" network)
  if (a === 10) return true; // 10.0.0.0/8 private
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
  if (a === 127) return true; // 127.0.0.0/8 loopback
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local & cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12 private
  if (a === 192 && b === 168) return true; // 192.168.0.0/16 private
  if (a >= 224) return true; // multicast & reserved (224.0.0.0+)
  return false;
}

function isBlockedIpv6(rawHost: string): boolean {
  const host = rawHost.toLowerCase();
  if (host === "::" || host === "::1" || host === "0:0:0:0:0:0:0:1") {
    return true;
  }

  // IPv4-mapped IPv6 in dotted form (::ffff:127.0.0.1)
  const dottedMapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(host);
  if (dottedMapped?.[1]) {
    const octets = parseIpv4Octets(dottedMapped[1]);
    return octets ? isBlockedIpv4(octets) : true;
  }

  // WHATWG URL normalizes ::ffff:127.0.0.1 to ::ffff:7f00:1
  const hexMapped = /^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/i.exec(host);
  if (hexMapped?.[1] && hexMapped?.[2]) {
    const hi = parseInt(hexMapped[1], 16);
    const lo = parseInt(hexMapped[2], 16);
    const octets: [number, number, number, number] = [
      (hi >> 8) & 0xff,
      hi & 0xff,
      (lo >> 8) & 0xff,
      lo & 0xff
    ];
    return isBlockedIpv4(octets);
  }

  // Unique local fc00::/7 (fc.. or fd..), link-local fe80::/10 (fe8..feb..), multicast ff00::/8
  if (/^f[cd][0-9a-f]{2}:/.test(host)) return true;
  if (/^fe[89ab][0-9a-f]:/.test(host)) return true;
  if (/^ff[0-9a-f]{2}:/.test(host)) return true;

  return false;
}

/**
 * Checks whether a target hostname or IP literal resolves to loopback, private,
 * link-local, metadata, or reserved internal destinations.
 */
export function isBlockedHost(hostname: string): boolean {
  const cleaned = hostname
    .trim()
    .toLowerCase()
    .replace(/\.+$/, "")
    .replace(/^\[|\]$/g, "");

  if (!cleaned) return true;
  if (
    cleaned === "localhost" ||
    cleaned.endsWith(".localhost") ||
    cleaned.endsWith(".local") ||
    cleaned.endsWith(".internal")
  ) {
    return true;
  }

  const ipv4 = parseIpv4Octets(cleaned);
  if (ipv4) {
    return isBlockedIpv4(ipv4);
  }

  if (cleaned.includes(":")) {
    return isBlockedIpv6(cleaned);
  }

  return false;
}

export type TargetUrlValidationResult =
  | { ok: true; url: URL }
  | { ok: false; status: 400 | 403; error: string };

/**
 * Validates that a target URL is http(s) and does not point to a blocked SSRF destination.
 */
export function validateTargetUrl(rawUrl: string): TargetUrlValidationResult {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { ok: false, status: 400, error: "Invalid target URL" };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { ok: false, status: 400, error: "Only http and https URLs are supported" };
  }

  if (isBlockedHost(parsed.hostname)) {
    return { ok: false, status: 403, error: "Target host is blocked by SSRF policy" };
  }

  return { ok: true, url: parsed };
}

/**
 * Streams a Response body up to maxBytes, cancelling and returning 413 if exceeded.
 */
export async function readBoundedBytes(
  response: Response,
  maxBytes: number = MAX_RESPONSE_BYTES
): Promise<{ ok: true; bytes: Uint8Array } | { ok: false; status: 413; error: string }> {
  const contentLengthRaw = response.headers.get("Content-Length");
  if (contentLengthRaw) {
    const declared = Number(contentLengthRaw);
    if (Number.isFinite(declared) && declared > maxBytes) {
      await response.body?.cancel();
      return { ok: false, status: 413, error: "Upstream feed exceeds maximum allowed size" };
    }
  }

  if (!response.body) {
    const buffer = await response.arrayBuffer();
    if (buffer.byteLength > maxBytes) {
      return { ok: false, status: 413, error: "Upstream feed exceeds maximum allowed size" };
    }
    return { ok: true, bytes: new Uint8Array(buffer) };
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!value) continue;

    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      return { ok: false, status: 413, error: "Upstream feed exceeds maximum allowed size" };
    }
    chunks.push(value);
  }

  const combined = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { ok: true, bytes: combined };
}
