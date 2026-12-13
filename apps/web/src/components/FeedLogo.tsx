import { useEffect, useState } from "react";
import { getTitleInitial } from "../lib/monogram";

const NON_PUBLIC_HOST_EXACT = new Set([
  "localhost",
  "127.0.0.1",
  "0.0.0.0",
  "::1",
  "[::1]",
  "example.com",
  "example.org",
  "example.net"
]);

function extractPublicHostname(rawCandidate?: string | null): string | null {
  if (!rawCandidate) return null;
  const trimmed = rawCandidate.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    const hostname = parsed.hostname.toLowerCase();
    if (!hostname || !hostname.includes(".") || NON_PUBLIC_HOST_EXACT.has(hostname)) {
      return null;
    }
    if (
      hostname.endsWith(".example") ||
      hostname.endsWith(".local") ||
      hostname.endsWith(".localhost") ||
      hostname.endsWith(".invalid") ||
      hostname.endsWith(".test")
    ) {
      return null;
    }
    return hostname;
  } catch {
    return null;
  }
}

/**
 * Resolves a public publisher favicon URL from siteUrl (or http/https rawUrl),
 * skipping local/placeholder domains so demo feeds fall back cleanly to monogram tiles.
 */
export function resolveFaviconUrl(
  siteUrl?: string | null,
  rawUrl?: string | null
): string | null {
  const hostname =
    extractPublicHostname(siteUrl) ?? extractPublicHostname(rawUrl);
  if (!hostname) return null;
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(hostname)}&sz=64`;
}

export function FeedLogo({
  title,
  siteUrl,
  rawUrl,
  size = "sm",
  className = ""
}: {
  title: string;
  siteUrl?: string | null;
  rawUrl?: string | null;
  size?: "sm" | "md";
  className?: string;
}) {
  const faviconUrl = resolveFaviconUrl(siteUrl, rawUrl);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [faviconUrl]);

  const sizeClass =
    size === "md" ? "h-[18px] w-[18px]" : "h-4 w-4";

  if (faviconUrl && !failed) {
    return (
      <span
        data-lantern-feed-logo="favicon"
        aria-hidden="true"
        className={`inline-grid ${sizeClass} shrink-0 place-items-center overflow-hidden rounded-[4px] border-[0.5px] border-[var(--lantern-hairline)] bg-[var(--lantern-canvas)] ${className}`}
      >
        <img
          src={faviconUrl}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full object-contain"
        />
      </span>
    );
  }

  return (
    <span
      data-lantern-feed-logo="monogram"
      aria-hidden="true"
      className={`inline-grid ${sizeClass} shrink-0 place-items-center rounded-[4px] border-[0.5px] border-[var(--lantern-hairline-strong)] bg-[var(--lantern-canvas)] text-[10px] font-semibold leading-none text-[var(--lantern-ink-title)] ${className}`}
      style={{ fontFamily: "var(--lantern-font-display)" }}
    >
      {getTitleInitial(title)}
    </span>
  );
}
