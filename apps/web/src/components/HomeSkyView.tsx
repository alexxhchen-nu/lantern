import type { CSSProperties } from "react";
import type { Article } from "@lantern/protocol";
import type { HomeLayout } from "@lantern/app-state";
import {
  ArrowRight,
  Calendar,
  Columns3,
  LayoutGrid,
  List,
  PanelLeftClose,
  PanelLeftOpen,
  Sparkles,
  Star
} from "lucide-react";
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

function formatMastheadDate(now: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat("zh-CN", {
      year: "numeric",
      month: "long",
      day: "numeric",
      weekday: "long"
    }).format(now);
  } catch {
    return now.toISOString().slice(0, 10);
  }
}

export function HomeSkyView({
  articles,
  layout,
  onChangeLayout,
  showCovers,
  onOpenArticle,
  onShowAllRead,
  sidebarCollapsed = false,
  onToggleSidebar
}: {
  articles: readonly Article[];
  layout: HomeLayout;
  onChangeLayout: (layout: HomeLayout) => void;
  showCovers: boolean;
  onOpenArticle: (articleId: string) => void;
  onShowAllRead: () => void;
  sidebarCollapsed?: boolean;
  onToggleSidebar?: () => void;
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

  const leadArticle = articles[0];
  const secondaryArticles = articles.slice(1);

  return (
    <section
      data-lantern-screen="home-sky"
      data-lantern-region="reader"
      className="lantern-vt-stage lantern-stage-in h-full overflow-y-auto bg-[var(--lantern-canvas)] px-6 py-8 md:px-12 md:py-10"
    >
      <div className="mx-auto max-w-[1040px]">
        {/* Apple News–inspired left-aligned editorial masthead + 0.5px hairline */}
        <header className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b-[0.5px] border-[var(--lantern-hairline-strong)] pb-5">
          <div>
            <div className="flex items-center gap-2.5">
              {onToggleSidebar ? (
                <button
                  type="button"
                  aria-label={sidebarCollapsed ? "展开左侧栏" : "收起左侧栏"}
                  title="收起/展开左侧栏 ([)"
                  onClick={onToggleSidebar}
                  className="lantern-press hidden h-7 w-7 place-items-center rounded-lg text-[var(--lantern-ink-muted)] hover:bg-[var(--lantern-surface-hover)] hover:text-[var(--lantern-ink-title)] md:grid"
                >
                  {sidebarCollapsed ? (
                    <PanelLeftOpen className="lantern-icon-snap h-4 w-4" />
                  ) : (
                    <PanelLeftClose className="lantern-icon-snap h-4 w-4" />
                  )}
                </button>
              ) : null}
              <h1
                className="text-[1.75rem] font-semibold leading-tight tracking-[-0.025em] text-[var(--lantern-ink-title)]"
                style={{ fontFamily: "var(--lantern-font-display)" }}
              >
                今日天幕
              </h1>
            </div>
            <p
              data-lantern-meta="true"
              className="mt-1.5 inline-flex items-center gap-1.5 text-[12.5px] tabular-nums text-[var(--lantern-ink-muted)]"
            >
              <Calendar className="h-3.5 w-3.5 shrink-0" />
              <span>{formatMastheadDate()}</span>
              <span>·</span>
              <span>{articles.length} 篇更新</span>
            </p>
          </div>

          <div
            role="group"
            aria-label="首页视图切换"
            className="inline-flex items-center gap-1 rounded-full border-[0.5px] border-[var(--lantern-hairline)] bg-[var(--lantern-surface-soft)] p-1"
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
                  <Icon className="lantern-icon-snap h-3.5 w-3.5" />
                  {label}
                </button>
              );
            })}
          </div>
        </header>

        {/* Layout 1: Lead Story Hero + Editorial Columns */}
        {layout === "editorial" && leadArticle ? (
          <div key="editorial" data-lantern-home-layout="editorial" className="space-y-8">
            <button
              type="button"
              data-lantern-lead-story="true"
              data-lantern-home-article={leadArticle.id}
              onClick={() => runViewTransition(() => onOpenArticle(leadArticle.id))}
              className="lantern-card-interactive group block w-full rounded-2xl border-[0.5px] border-[var(--lantern-hairline)] bg-[var(--lantern-surface-soft)] p-6 text-left outline-none hover:border-[var(--lantern-hairline-strong)] focus-visible:ring-2 focus-visible:ring-[var(--lantern-ink-title)]"
            >
              {showCovers && leadArticle.thumbnailUrl ? (
                <img
                  src={leadArticle.thumbnailUrl}
                  alt=""
                  data-lantern-article-cover="true"
                  className="mb-4 h-52 w-full rounded-xl bg-transparent object-contain"
                />
              ) : null}
              <div
                data-lantern-meta="true"
                className="mb-3 flex items-center justify-between gap-3 text-[12px] tabular-nums"
              >
                <span className="font-semibold text-[var(--lantern-ink-title)]">
                  {leadArticle.author ?? "Lantern"}
                </span>
                <span className="inline-flex items-center gap-1.5 text-[var(--lantern-ink-muted)]">
                  <Sparkles className="h-3.5 w-3.5 text-[var(--lantern-seal)]" />
                  <span>头条精选 · {formatShortAge(leadArticle.publishedAt)}</span>
                </span>
              </div>
              <h2
                className="mb-3 text-[1.45rem] font-semibold leading-[1.28] tracking-[-0.02em] text-[var(--lantern-ink-title)] md:text-[1.75rem]"
                style={{ fontFamily: "var(--lantern-font-display)" }}
              >
                {leadArticle.title}
              </h2>
              <p className="max-w-3xl text-[14.5px] leading-[1.75] text-[var(--lantern-ink-muted)]">
                {leadArticle.summary}
              </p>
              <div className="mt-5 flex items-center justify-between border-t-[0.5px] border-[var(--lantern-hairline)] pt-3 text-[12px] text-[var(--lantern-ink-muted)]">
                <span className="inline-flex items-center gap-1">
                  {leadArticle.isStarred ? (
                    <>
                      <Star className="h-3 w-3 text-[var(--lantern-seal)]" fill="currentColor" />
                      <span>已星标</span>
                    </>
                  ) : (
                    <span>{leadArticle.isRead ? "已读" : "未读"}</span>
                  )}
                </span>
                <span className="inline-flex items-center gap-1 font-medium text-[var(--lantern-ink-title)]">
                  进入阅读
                  <ArrowRight className="lantern-icon-snap h-3.5 w-3.5" />
                </span>
              </div>
            </button>

            {secondaryArticles.length > 0 ? (
              <div className="grid grid-cols-1 gap-y-8 md:grid-cols-2 md:divide-x md:divide-[var(--lantern-hairline)] xl:grid-cols-3">
                {secondaryArticles.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    data-lantern-home-article={item.id}
                    onClick={() => runViewTransition(() => onOpenArticle(item.id))}
                    style={{ "--stagger-i": Math.min(idx, 5) } as CSSProperties}
                    className="lantern-card-interactive lantern-stagger-item group flex flex-col justify-between px-0 py-1 text-left outline-none focus-visible:ring-2 focus-visible:ring-[var(--lantern-ink-title)] md:px-6 md:first:pl-0"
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
                        className="mb-2 flex items-center justify-between gap-2 text-[12px] font-medium tracking-[0.02em] tabular-nums"
                      >
                        <span className="text-[var(--lantern-ink-muted)]">
                          {item.author ?? "Lantern"}
                        </span>
                        <span className="font-mono tabular-nums text-[var(--lantern-ink-muted)]">
                          {formatShortAge(item.publishedAt)}
                        </span>
                      </div>
                      <h2
                        className={`mb-2.5 text-[1.15rem] leading-[1.36] tracking-[-0.015em] transition-colors group-hover:text-[var(--lantern-ink-title)] ${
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
                    <div className="mt-5 flex items-center justify-between border-t-[0.5px] border-[var(--lantern-hairline)] pt-3 text-[12px] text-[var(--lantern-ink-muted)]">
                      <span>{item.isRead ? "已读" : "未读"}</span>
                      <span className="inline-flex items-center gap-1 transition-colors group-hover:text-[var(--lantern-ink-title)]">
                        {item.isStarred ? (
                          <>
                            <Star className="h-3 w-3 text-[var(--lantern-seal)]" fill="currentColor" />
                            <span>星标</span>
                          </>
                        ) : (
                          <>
                            点击阅读
                            <ArrowRight className="lantern-icon-snap h-3 w-3" />
                          </>
                        )}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}

        {/* Layout 2: Lead-highlighted Calm Editorial Card Grid */}
        {layout === "card" ? (
          <div
            key="card"
            data-lantern-home-layout="card"
            className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3"
          >
            {articles.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                data-lantern-lead-story={idx === 0 ? "true" : undefined}
                data-lantern-home-article={item.id}
                onClick={() => runViewTransition(() => onOpenArticle(item.id))}
                style={{ "--stagger-i": Math.min(idx, 5) } as CSSProperties}
                className={`lantern-card-interactive lantern-stagger-item group flex flex-col justify-between rounded-2xl border-[0.5px] border-[var(--lantern-hairline)] bg-[var(--lantern-surface-soft)] p-5 text-left outline-none hover:border-[var(--lantern-hairline-strong)] focus-visible:ring-2 focus-visible:ring-[var(--lantern-ink-title)] ${
                  idx === 0 ? "md:col-span-2" : ""
                }`}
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
                  <div
                    data-lantern-meta="true"
                    className="mb-3 flex items-center justify-between gap-2 text-[12px] tabular-nums"
                  >
                    <span className="rounded-full bg-[var(--lantern-canvas)] px-2.5 py-0.5 text-[12px] font-medium text-[var(--lantern-ink-title)]">
                      {item.author ?? "Lantern"}
                    </span>
                    <span className="font-mono tabular-nums text-[var(--lantern-ink-muted)]">
                      {formatShortAge(item.publishedAt)}
                    </span>
                  </div>
                  <h2
                    className={`mb-2 leading-[1.36] tracking-[-0.015em] ${
                      idx === 0 ? "text-[1.35rem]" : "text-[1.12rem]"
                    } ${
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
                <div className="mt-5 flex items-center justify-between border-t-[0.5px] border-[var(--lantern-hairline)] pt-3 text-[12px] text-[var(--lantern-ink-muted)]">
                  <span className="inline-flex items-center gap-1">
                    {item.isStarred ? (
                      <>
                        <Star className="h-3 w-3 text-[var(--lantern-seal)]" fill="currentColor" />
                        <span>星标</span>
                      </>
                    ) : (
                      <span>{item.isRead ? "已读" : "未读"}</span>
                    )}
                  </span>
                  <span className="inline-flex items-center gap-1 transition-colors group-hover:text-[var(--lantern-ink-title)]">
                    阅读
                    <ArrowRight className="lantern-icon-snap h-3 w-3" />
                  </span>
                </div>
              </button>
            ))}
          </div>
        ) : null}

        {/* Layout 3: Airier Compact Typographic List */}
        {layout === "list" ? (
          <div key="list" data-lantern-home-layout="list" className="mx-auto max-w-[46rem]">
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
                    className="mb-1 flex items-center gap-2 text-[12px] tabular-nums"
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
