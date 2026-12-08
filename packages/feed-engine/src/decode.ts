function normalizeCharsetLabel(raw: string): string {
  const cleaned = raw.trim().replace(/^["']|["']$/g, "").toLowerCase();
  if (cleaned === "utf8") return "utf-8";
  if (cleaned === "gb2312" || cleaned === "gb_2312" || cleaned === "x-gbk") return "gbk";
  return cleaned || "utf-8";
}

function readLatin1Prefix(bytes: Uint8Array, maxLen = 1024): string {
  const limit = Math.min(bytes.length, maxLen);
  let out = "";
  for (let i = 0; i < limit; i++) {
    out += String.fromCharCode(bytes[i] ?? 0);
  }
  return out;
}

/**
 * Detects the character encoding from HTTP Content-Type charset or XML declaration.
 * Defaults to "utf-8" when absent.
 */
export function detectCharset(bytes: Uint8Array, contentType?: string | null): string {
  if (contentType) {
    const match = /charset\s*=\s*([^;\s"']+|"[^"]+"|'[^']+')/i.exec(contentType);
    if (match?.[1]) {
      return normalizeCharsetLabel(match[1]);
    }
  }

  const head = readLatin1Prefix(bytes, 1024);
  const xmlMatch = /<\?xml[^>]*encoding\s*=\s*["']([^"']+)["']/i.exec(head);
  if (xmlMatch?.[1]) {
    return normalizeCharsetLabel(xmlMatch[1]);
  }

  return "utf-8";
}

/**
 * Decodes raw feed bytes into string using UTF-8, GBK, or GB18030,
 * falling back safely to UTF-8 for missing or unsupported encodings.
 */
export function decodeFeedBytes(bytes: Uint8Array, contentType?: string | null): string {
  const charset = detectCharset(bytes, contentType);
  try {
    return new TextDecoder(charset, { fatal: false }).decode(bytes);
  } catch {
    return new TextDecoder("utf-8", { fatal: false }).decode(bytes);
  }
}
