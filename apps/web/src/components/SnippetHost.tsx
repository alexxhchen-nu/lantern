import type { ThemeSnippet } from "@lantern/protocol";

export function isSafeModeSearch(search: string): boolean {
  return new URLSearchParams(search).get("safe_mode") === "1";
}

/** Strips HTML tags before injecting user CSS snippets (Inoreader pattern). */
export function sanitizeSnippetCss(css: string): string {
  return css.replace(/<[^>]*>/g, "");
}

export function SnippetHost({
  snippets,
  search = typeof window !== "undefined" ? window.location.search : ""
}: {
  snippets: readonly ThemeSnippet[];
  search?: string;
}) {
  const safeMode = isSafeModeSearch(search);

  if (safeMode) {
    return (
      <div
        role="status"
        data-lantern-safe-mode="true"
        className="border-b border-[var(--lantern-hairline)] bg-[var(--lantern-surface-warm)] px-4 py-2 text-xs text-[var(--lantern-ink-title)]"
      >
        安全模式已启用（?safe_mode=1）：已跳过加载用户自定义 CSS 片段。
      </div>
    );
  }

  const active = snippets.filter((s) => s.enabled);
  if (active.length === 0) return null;

  return (
    <>
      {active.map((snippet) => (
        <style key={snippet.id} data-lantern-snippet={snippet.id}>
          {sanitizeSnippetCss(snippet.css)}
        </style>
      ))}
    </>
  );
}
