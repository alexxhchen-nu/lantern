import DOMPurify from "dompurify";

let hookRegistered = false;

function ensureExternalLinkHook(): void {
  if (hookRegistered) return;
  hookRegistered = true;

  DOMPurify.addHook("afterSanitizeAttributes", (node) => {
    if (node.tagName === "A") {
      const href = node.getAttribute("href") ?? "";
      if (/^https?:\/\//i.test(href)) {
        node.setAttribute("target", "_blank");
        node.setAttribute("rel", "noopener noreferrer");
      }
    }
  });
}

/**
 * Sanitizes external RSS/Atom HTML payloads before rendering into the reader surface.
 * Strips scripts, styles, event handlers, and javascript: URIs, and secures external links.
 */
export function sanitizeArticleHtml(html: string): string {
  ensureExternalLinkHook();
  return DOMPurify.sanitize(html, {
    FORBID_TAGS: ["script", "style", "iframe", "object", "embed", "form", "input"],
    FORBID_ATTR: ["style"],
    ALLOW_UNKNOWN_PROTOCOLS: false
  });
}
