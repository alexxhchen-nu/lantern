import type { CSSProperties } from "react";
import type { Article } from "@lantern/protocol";
import type { HomeLayout } from "@lantern/app-state";
import { Columns3, LayoutGrid, List } from "lucide-react";
import { EmptySkyState } from "./EmptySkyState";
import { runViewTransition } from "../lib/motion";
import { getTitleInitial } from "../lib/monogram";

function formatShortAge(ts: number): string {
  const diffMin = Math.max(1, Math.round((Date.now() - ts) / 60_000));
  if (diffMin < 60) return `${diffMin}m`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h`;
  return `${Math.round(diffHr / 24)}d`;
}

export function HomeSkyView({
  articles,
  layout,
  onChangeLayout,
  showCovers,
  onOpenArticle,
  onShowAllRead
}: {
  articles: readonly Article[];
  layout: HomeLayout;
  onChangeLayout: (layout: HomeLayout) => void;
  showCovers: boolean;
  onOpenArticle: (articleId: string) => void;
  onShowAllRead: () => void;
}) {
  if (articles.length === 0) {
    return (
      <section
        data-lantern-screen="home-sky"
        data-lantern-region="reader"
        className="h-full overflow-y-auto bg-[var(--lantern-canvas)]"
      >
        <EmptySkyState onShowAllRead={onShowAllRead} />
      </section>
    );
  }

  return (
    <section
      data-lantern-screen="home-sky"
      data-lantern-region="reader"
      className="lantern-vt-stage lantern-stage-in h-full overflow-y-auto bg-[var(--lantern-canvas)] px-6 py-10 md:px-14 md:py-12"
    >
      <div className="mx-auto max-w-[1040px]">
        {/* The New Yorker inspired centered emblem masthead with hairline rule */}
        <header className="mb-10 border-b border-[var(--lantern-hairline-strong)] pb-6">
          <div className="flex flex-col items-center text-center">
            <img
              src="/brand/lantern-solitary.webp"
              alt=""
              aria-hidden="true"
              className="mb-2 h-14 w-14 bg-transparent object-contain"
            />
            <h1
              className="text-[1.75rem] font-semibold tracking-[0.04em] text-[var(--lantern-ink-title)]"
              style={{ fontFamily: "var(--lantern-font-display)" }}
            >
              今日天幕
            </h1>
            <p className="mt-1.5 text-[12.5px] text-[var(--lantern-ink-muted)]">
              远方点亮的灯，安静浮在这里
            </p>
          </div>

          <div className="mt-5 flex justify-end">
            <div
              role="group"
              aria-label="首页视图切换"
              className="inline-flex items-center gap-1 rounded-full border border-[var(--lantern-hairline)] bg-[var(--lantern-surface-soft)] p-1"
            >
              {(
                [
                  { id: "editorial", label: "杂志栏", Icon: Columns3 },
                  { id: "card", label: "卡片", Icon: LayoutGrid },
                  { id: "list", label: "列表", Icon: List }
                ] as const
              ).map(({ id, label, Icon }) => {
                const active = layout === id;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => runViewTransition(() => onChangeLayout(id))}
                    className={`lantern-press inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-medium ${
                      active
                        ? "bg-[var(--lantern-canvas)] text-[var(--lantern-ink-title)] shadow-xs"
                        : "text-[var(--lantern-ink-muted)] hover:text-[var(--lantern-ink-title)]"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        </header>

        {/* Layout 1: The New Yorker inspired vertical-hairline editorial columns */}
        {layout === "editorial" ? (
          <div
            key="editorial"
            data-lantern-home-layout="editorial"
            className="grid grid-cols-1 gap-y-8 md:grid-cols-2 md:divide-x md:divide-[var(--lantern-hairline)] xl:grid-cols-3"
          >
            {articles.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                data-lantern-home-article={item.id}
                onClick={() => runViewTransition(() => onOpenArticle(item.id))}
                style={{ "--stagger-i": Math.min(idx, 5) } as CSSProperties}
                className="lantern-card-interactive lantern-stagger-item group flex flex-col justify-between px-0 text-left outline-none focus-visible:ring-2 focus-visible:ring-[var(--lantern-ink-title)] md:px-7 md:first:pl-0"
              >
                <div>
                  {showCovers && item.thumbnailUrl ? (
                    <img
                      src={item.thumbnailUrl}
                      alt=""
                      data-lantern-article-cover="true"
                      className="mb-4 h-40 w-full rounded-xl bg-transparent object-contain"
                    />
                  ) : null}
                  <div
                    data-lantern-meta="true"
                    className="mb-2 flex items-center justify-between gap-2 text-[11.5px] font-medium tracking-[0.02em] tabular-nums"
                  >
                    <span className="text-[var(--lantern-ink-muted)]">
                      {item.author ?? "Lantern"}
                    </span>
                    <span className="font-mono tabular-nums text-[var(--lantern-ink-muted)]">
                      {formatShortAge(item.publishedAt)}
                    </span>
                  </div>
                  <h2
                    className={`mb-2.5 text-[1.2rem] leading-[1.36] tracking-[-0.015em] transition-colors group-hover:text-[var(--lantern-ink-title)] ${
                      item.isRead
                        ? "font-normal text-[var(--lantern-ink-muted)]"
                        : "font-semibold text-[var(--lantern-ink-title)]"
                    }`}
                    style={{ fontFamily: "var(--lantern-font-display)" }}
                  >
                    {item.title}
                  </h2>
                  <p className="line-clamp-3 text-[13.5px] leading-[1.7] text-[var(--lantern-ink-muted)]">
                    {item.summary}
                  </p>
                </div>
                <div className="mt-5 flex items-center justify-between border-t border-[var(--lantern-hairline)] pt-3 text-[11.5px] text-[var(--lantern-ink-muted)]">
                  <span>{item.isRead ? "已读" : "未读"}</span>
                  <span className="inline-flex items-center gap-0.5 transition-colors group-hover:text-[var(--lantern-ink-title)]">
                    {item.isStarred ? (
                      "朱印收藏"
                    ) : (
                      <>
                        点击阅读
                        <span
                          aria-hidden="true"
                          className="inline-block transition-transform duration-200 group-hover:translate-x-0.5"
                        >
                          →
                        </span>
                      </>
                    )}
                  </span>
                </div>
              </button>
            ))}
          </div>
        ) : null}

        {/* Layout 2: Serus inspired calm matte editorial card grid */}
        {layout === "card" ? (
          <div
            key="card"
            data-lantern-home-layout="card"
            className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
          >
            {articles.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                data-lantern-home-article={item.id}
                onClick={() => runViewTransition(() => onOpenArticle(item.id))}
                style={{ "--stagger-i": Math.min(idx, 5) } as CSSProperties}
                className="lantern-card-interactive lantern-stagger-item group flex flex-col justify-between rounded-2xl border border-[var(--lantern-hairline)] bg-[var(--lantern-surface-soft)] p-5 text-left outline-none hover:border-[var(--lantern-hairline-strong)] focus-visible:ring-2 focus-visible:ring-[var(--lantern-ink-title)]"
              >
                <div>
                  {showCovers && item.thumbnailUrl ? (
                    <img
                      src={item.thumbnailUrl}
                      alt=""
                      data-lantern-article-cover="true"
                      className="mb-4 h-36 w-full rounded-xl bg-transparent object-contain"
                    />
                  ) : null}
                  <div className="mb-3 flex items-center justify-between gap-2 text-[11.5px]">
                    <span className="font-mono tabular-nums text-[var(--lantern-ink-muted)]">
                      {formatShortAge(item.publishedAt)}
                    </span>
                    <span className="rounded-full bg-[var(--lantern-canvas)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--lantern-ink-body)]">
                      {item.author ?? "Lantern"}
                    </span>
                  </div>
                  <h2
                    className={`mb-2 text-[1.15rem] leading-[1.38] tracking-[-0.015em] ${
                      item.isRead
                        ? "font-normal text-[var(--lantern-ink-muted)]"
                        : "font-semibold text-[var(--lantern-ink-title)]"
                    }`}
                    style={{ fontFamily: "var(--lantern-font-display)" }}
                  >
                    {item.title}
                  </h2>
                  <p className="line-clamp-3 text-[13px] leading-[1.68] text-[var(--lantern-ink-muted)]">
                    {item.summary}
                  </p>
                </div>
                <div className="mt-5 flex items-center justify-between text-[11.5px] text-[var(--lantern-ink-muted)]">
                  <span>{item.isStarred ? "★ 朱印收藏" : item.isRead ? "已读" : "未读"}</span>
                  <span className="inline-flex items-center gap-0.5 transition-colors group-hover:text-[var(--lantern-ink-title)]">
                    阅读
                    <span
                      aria-hidden="true"
                      className="inline-block transition-transform duration-200 group-hover:translate-x-0.5"
                    >
                      →
                    </span>
                  </span>
                </div>
              </button>
            ))}
          </div>
        ) : null}

        {/* Layout 3: Compact typographic list */}
        {layout === "list" ? (
          <div
            key="list"
            data-lantern-home-layout="list"
            className="mx-auto max-w-[46rem]"
          >
            {articles.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                data-lantern-home-article={item.id}
                onClick={() => runViewTransition(() => onOpenArticle(item.id))}
                style={{ "--stagger-i": Math.min(idx, 5) } as CSSProperties}
                className={`lantern-row-interactive lantern-stagger-item flex w-full items-start justify-between gap-5 rounded-xl px-2 py-4 text-left outline-none hover:bg-[var(--lantern-surface-hover)] focus-visible:ring-2 focus-visible:ring-[var(--lantern-ink-title)] ${
                  idx > 0 ? "border-t-[0.5px] border-[var(--lantern-hairline)]" : ""
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div
                    data-lantern-meta="true"
                    className="mb-1 flex items-center gap-2 text-[11.5px] tabular-nums"
                  >
                    {!item.isRead ? (
                      <span
                        aria-hidden="true"
                        className="h-[6px] w-[6px] rounded-full bg-[var(--lantern-seal)]"
                      />
                    ) : null}
                    <span className="font-medium text-[var(--lantern-ink-muted)]">
                      {item.author ?? "Lantern"}
                    </span>
                    <span className="font-mono tabular-nums text-[var(--lantern-ink-muted)]">
                      · {formatShortAge(item.publishedAt)}
                    </span>
                  </div>
                  <h2
                    className={`text-[1.08rem] leading-[1.42] ${
                      item.isRead
                        ? "font-normal text-[var(--lantern-ink-muted)]"
                        : "font-semibold text-[var(--lantern-ink-title)]"
                    }`}
                    style={{ fontFamily: "var(--lantern-font-display)" }}
                  >
                    {item.title}
                  </h2>
                  <p className="mt-1 line-clamp-1 text-[13px] text-[var(--lantern-ink-muted)]">
                    {item.summary}
                  </p>
                </div>
                {showCovers ? (
                  item.thumbnailUrl ? (
                    <img
                      src={item.thumbnailUrl}
                      alt=""
                      data-lantern-article-cover="true"
                      className="h-[52px] w-[52px] shrink-0 rounded-xl bg-transparent object-contain"
                    />
                  ) : (
                    <span
                      data-lantern-monogram="true"
                      aria-hidden="true"
                      className="grid h-[52px] w-[52px] shrink-0 place-items-center rounded-[3px] border-[0.5px] border-[var(--lantern-hairline-strong)] bg-transparent text-[18px] font-semibold text-[var(--lantern-ink-title)]"
                      style={{ fontFamily: "var(--lantern-font-display)" }}
                    >
                      {getTitleInitial(item.title)}
                    </span>
                  )
                ) : null}
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}
