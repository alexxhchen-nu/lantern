import { useEffect, useRef, useState } from "react";
import type { Article, Feed, ThemeSnippet } from "@lantern/protocol";
import {
  LanternProvider,
  useLanternWorkspace,
  type LanternPorts,
  type SmartView
} from "@lantern/app-state";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup
} from "@/components/ui/resizable";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Archive,
  ArchiveRestore,
  Check,
  ExternalLink,
  LayoutGrid,
  List,
  Plus,
  RefreshCw,
  Search,
  Settings2,
  Star
} from "lucide-react";
import { SnippetHost } from "./components/SnippetHost";
import { WelcomeGallery } from "./components/WelcomeGallery";
import { EmptySkyState } from "./components/EmptySkyState";
import { HomeSkyView } from "./components/HomeSkyView";
import { ReadingControlsDrawer } from "./components/ReadingControlsDrawer";
import { CommandPalette } from "./components/CommandPalette";
import { runViewTransition } from "./lib/motion";
import { getTitleInitial } from "./lib/monogram";
import { sanitizeArticleHtml } from "./lib/sanitize";
import {
  clearProxyConfig,
  readProxyConfig,
  saveProxyConfig,
  type ProxyConfig
} from "./lib/proxy-fetcher";
import {
  applyAppearanceToDocument,
  getSystemPrefersDark,
  readAppearancePreferences,
  resolveColorScheme,
  saveAppearancePreferences,
  subscribeSystemColorScheme
} from "./lib/appearance";

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
}

function formatRelativeAge(ts: number): string {
  const diffMin = Math.max(1, Math.round((Date.now() - ts) / 60_000));
  if (diffMin < 60) return `${diffMin}m`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h`;
  return `${Math.round(diffHr / 24)}d`;
}

function LanternShell({
  initialFeeds = [],
  initialArticles = [],
  initialSnippets = [],
  search
}: {
  initialFeeds?: readonly Feed[];
  initialArticles?: readonly Article[];
  initialSnippets?: readonly ThemeSnippet[];
  search?: string;
}) {
  const [proxyConfig, setProxyConfig] = useState<ProxyConfig>(() => readProxyConfig());
  const [initialAppearance] = useState(() => readAppearancePreferences());
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() =>
    getSystemPrefersDark()
  );
  const workspace = useLanternWorkspace({
    feeds: initialFeeds,
    articles: initialArticles,
    snippets: initialSnippets,
    initialAppearance,
    rsshubInstance: proxyConfig.rsshubInstance
  });

  const resolvedTheme = resolveColorScheme(workspace.colorScheme, systemPrefersDark);

  const [controlsOpen, setControlsOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [addFeedOpen, setAddFeedOpen] = useState(false);
  const [timelineQuery, setTimelineQuery] = useState("");
  const [feedInput, setFeedInput] = useState("");
  const [feedError, setFeedError] = useState<string | null>(null);
  const readerScrollRef = useRef<HTMLElement | null>(null);

  // Reset reader scroll position cleanly when switching articles
  useEffect(() => {
    if (readerScrollRef.current) {
      readerScrollRef.current.scrollTop = 0;
    }
  }, [workspace.activeArticle?.id]);

  // Listen to OS prefers-color-scheme updates when using "system" mode
  useEffect(() => subscribeSystemColorScheme(setSystemPrefersDark), []);

  // Sync Layer 1 appearance tokens to document root and persist synchronously
  useEffect(() => {
    applyAppearanceToDocument(workspace.appearance, resolvedTheme);
    saveAppearancePreferences(workspace.appearance);
  }, [workspace.appearance, resolvedTheme]);

  // Global keyboard shortcuts: Cmd/Ctrl+K, j, k, s, m, o
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCommandOpen((prev) => !prev);
        return;
      }

      if (isEditableTarget(event.target) || event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }

      const key = event.key.toLowerCase();
      if (key === "j") {
        event.preventDefault();
        workspace.stepArticle(1);
      } else if (key === "k") {
        event.preventDefault();
        workspace.stepArticle(-1);
      } else if (key === "s" && workspace.activeArticle) {
        event.preventDefault();
        workspace.toggleStar(workspace.activeArticle.id);
      } else if (key === "m" && workspace.activeArticle) {
        event.preventDefault();
        workspace.toggleRead(workspace.activeArticle.id);
      } else if (key === "e" && workspace.activeArticle) {
        event.preventDefault();
        workspace.toggleArchive(workspace.activeArticle.id);
      } else if (key === "o" && workspace.activeArticle?.url) {
        event.preventDefault();
        window.open(workspace.activeArticle.url, "_blank", "noopener,noreferrer");
      } else if (key === "r" && workspace.feeds.length > 0) {
        event.preventDefault();
        void workspace.refreshAllFeeds();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [workspace]);

  const handleAddFeedSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const added = workspace.importSubscriptions(feedInput);
    if (added === 0) {
      setFeedError("请输入有效的 OPML 内容，或以 http(s):// / rsshub:// 开头的订阅链接。");
      return;
    }
    setFeedError(null);
    setFeedInput("");
    setAddFeedOpen(false);
  };

  const hasSubscriptions = workspace.feeds.length > 0;
  const isHomeView = workspace.selectedFeedId === null && workspace.view === "home";
  const activeNonArchivedArticles = workspace.articles.filter((a) => !a.isArchived);
  const normalizedTimelineQuery = timelineQuery.trim().toLowerCase();
  const filteredTimelineArticles = normalizedTimelineQuery
    ? workspace.visibleArticles.filter((article) => {
        const haystack = `${article.title} ${article.summary} ${article.author ?? ""}`.toLowerCase();
        return haystack.includes(normalizedTimelineQuery);
      })
    : workspace.visibleArticles;
  const feedErrorCount = Object.values(workspace.feedSyncStatus).filter(
    (s) => s.status === "error"
  ).length;

  return (
    <div className="min-h-screen bg-[var(--lantern-canvas)] text-[var(--lantern-ink-body)]">
      <div className="lantern-paper-grain" aria-hidden="true" />
      <SnippetHost snippets={workspace.snippets} search={search} />

      {!workspace.isHydrated ? (
        <div
          data-lantern-hydrating="true"
          className="min-h-screen bg-[var(--lantern-canvas)]"
        />
      ) : !hasSubscriptions ? (
        <WelcomeGallery
          onSelectPack={(packId) => runViewTransition(() => workspace.applyStarterPack(packId))}
          onImportText={(raw) => {
            let count = 0;
            runViewTransition(() => {
              count = workspace.importSubscriptions(raw);
            });
            return count;
          }}
        />
      ) : (
        <div className="h-screen w-full overflow-hidden">
          <ResizablePanelGroup orientation="horizontal" className="h-full w-full">
            {/* LEFT: Quiet Cotton Sidebar */}
            <ResizablePanel
              defaultSize="16%"
              minSize="13%"
              maxSize="24%"
              className="hidden md:block"
            >
              <aside
                data-lantern-region="sidebar"
                className="flex h-full flex-col border-r border-[var(--lantern-hairline)] bg-[var(--lantern-surface-soft)] px-3.5 py-4"
              >
                <div className="mb-5 flex items-center justify-between px-2">
                  <div className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="grid h-5 w-5 place-items-center rounded-[5px] bg-[var(--lantern-seal)] text-[11px] font-semibold text-white"
                      style={{ fontFamily: "var(--lantern-font-display)" }}
                    >
                      灯
                    </span>
                    <span
                      className="text-[15.5px] font-semibold tracking-tight text-[var(--lantern-ink-title)]"
                      style={{ fontFamily: "var(--lantern-font-display)" }}
                    >
                      Lantern
                    </span>
                  </div>
                  <button
                    type="button"
                    aria-label="打开命令面板"
                    title="搜索 ⌘K"
                    onClick={() => setCommandOpen(true)}
                    className="lantern-press grid h-7 w-7 place-items-center rounded-lg text-[var(--lantern-ink-muted)] hover:bg-[var(--lantern-surface-hover)] hover:text-[var(--lantern-ink-title)]"
                  >
                    <Search className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="mb-5">
                  <p className="px-2.5 pb-1.5 text-[11.5px] font-medium text-[var(--lantern-ink-muted)]">
                    视图
                  </p>
                  <nav className="space-y-0.5">
                    {(
                      [
                        { id: "home", label: "首页", count: null },
                        { id: "unread", label: "全部未读", count: workspace.unreadCount },
                        { id: "today", label: "今日精选", count: activeNonArchivedArticles.length },
                        { id: "starred", label: "星标", count: workspace.starredCount }
                      ] as const
                    ).map((item) => {
                      const active =
                        workspace.selectedFeedId === null && workspace.view === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() =>
                            runViewTransition(() => {
                              workspace.setSelectedFeedId(null);
                              workspace.setView(item.id);
                            })
                          }
                          className={`lantern-press flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[13.5px] ${
                            active
                              ? "bg-[var(--lantern-surface-active)] font-medium text-[var(--lantern-ink-title)]"
                              : "text-[var(--lantern-ink-body)] hover:bg-[var(--lantern-surface-hover)]"
                          }`}
                        >
                          <span>{item.label}</span>
                          {!workspace.hideUnreadBadges && item.count !== null ? (
                            <span
                              data-lantern-unread-badge="true"
                              className="tabular-nums text-[12px] text-[var(--lantern-ink-muted)]"
                            >
                              {item.count}
                            </span>
                          ) : null}
                        </button>
                      );
                    })}
                  </nav>
                </div>

                <div className="min-h-0 flex-1 overflow-y-auto">
                  <p className="px-2.5 pb-1.5 text-[11.5px] font-medium text-[var(--lantern-ink-muted)]">
                    我的天幕
                  </p>
                  <nav className="space-y-0.5">
                    {workspace.feeds.map((feed) => {
                      const feedUnread = workspace.articles.filter(
                        (a) => a.feedId === feed.id && !a.isRead && !a.isArchived
                      ).length;
                      const feedSync = workspace.feedSyncStatus[feed.id];
                      const active = workspace.selectedFeedId === feed.id;
                      return (
                        <button
                          key={feed.id}
                          type="button"
                          onClick={() =>
                            runViewTransition(() => {
                              workspace.setSelectedFeedId(feed.id);
                              workspace.setView("all");
                            })
                          }
                          className={`lantern-press flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-[13px] ${
                            active
                              ? "bg-[var(--lantern-surface-active)] font-medium text-[var(--lantern-ink-title)]"
                              : "text-[var(--lantern-ink-body)] hover:bg-[var(--lantern-surface-hover)]"
                          }`}
                        >
                          <span className="truncate">{feed.title}</span>
                          <span className="flex shrink-0 items-center gap-1.5">
                            {feedSync?.status === "error" ? (
                              <span
                                data-lantern-feed-error="true"
                                title={feedSync.error}
                                aria-label={`${feed.title} 同步异常：${feedSync.error ?? "抓取失败"}`}
                                className="text-[11px] font-medium text-[var(--lantern-seal)]"
                              >
                                异常
                              </span>
                            ) : null}
                            {!workspace.hideUnreadBadges && feedUnread > 0 ? (
                              <span
                                data-lantern-unread-badge="true"
                                className="tabular-nums text-[12px] text-[var(--lantern-ink-muted)]"
                              >
                                {feedUnread}
                              </span>
                            ) : null}
                          </span>
                        </button>
                      );
                    })}
                  </nav>
                </div>

                {feedErrorCount > 0 ? (
                  <p
                    data-lantern-sync-errors="true"
                    className="mt-2 truncate px-2 text-[11px] text-[var(--lantern-seal)]"
                  >
                    {feedErrorCount} 个源同步异常，可按 R 重试
                  </p>
                ) : null}

                <div className="mt-3 flex items-center justify-between border-t border-[var(--lantern-hairline)] pt-3">
                  <button
                    type="button"
                    onClick={() => setAddFeedOpen(true)}
                    className="lantern-press inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[12.5px] text-[var(--lantern-ink-muted)] hover:bg-[var(--lantern-surface-hover)] hover:text-[var(--lantern-ink-title)]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    添加订阅
                  </button>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label="刷新全部订阅"
                      title="刷新全部订阅 (R)"
                      disabled={workspace.isRefreshing}
                      onClick={() => void workspace.refreshAllFeeds()}
                      className="lantern-press grid h-7 w-7 place-items-center rounded-lg text-[var(--lantern-ink-muted)] transition-colors hover:bg-[var(--lantern-surface-hover)] hover:text-[var(--lantern-ink-title)] disabled:opacity-50"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${workspace.isRefreshing ? "animate-spin" : ""}`}
                      />
                    </button>
                    <button
                      type="button"
                      aria-label="打开排版与样式片段"
                      onClick={() => setControlsOpen(true)}
                      className="lantern-press grid h-7 w-7 place-items-center rounded-lg text-[var(--lantern-ink-muted)] hover:bg-[var(--lantern-surface-hover)] hover:text-[var(--lantern-ink-title)]"
                    >
                      <Settings2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </aside>
            </ResizablePanel>

            <ResizableHandle className="hidden bg-[var(--lantern-hairline)] md:flex" />

            {/* CENTER: Home Sky Overview OR Pure White Centered Editorial Reader */}
            <ResizablePanel defaultSize={isHomeView ? "84%" : "59%"} minSize="38%">
              {isHomeView ? (
                <HomeSkyView
                  articles={activeNonArchivedArticles}
                  layout={workspace.homeLayout}
                  onChangeLayout={workspace.setHomeLayout}
                  showCovers={workspace.showCovers}
                  onOpenArticle={workspace.openArticleFromHome}
                  onShowAllRead={() => {
                    workspace.setSelectedFeedId(null);
                    workspace.setView("all");
                  }}
                />
              ) : (
              <section
                ref={readerScrollRef}
                data-lantern-region="reader"
                className="lantern-vt-stage lantern-stage-in relative h-full overflow-y-auto bg-[var(--lantern-canvas)] px-6 py-10 pb-28 md:px-14 md:py-12 md:pb-28"
              >
                {workspace.activeArticle ? (
                  <article
                    key={workspace.activeArticle.id}
                    className="lantern-article-in mx-auto w-full"
                    style={{ maxWidth: "var(--lantern-measure, 39rem)" }}
                  >
                    <div
                      data-lantern-meta="true"
                      className="mb-6 flex items-center justify-between text-[12px] tabular-nums text-[var(--lantern-ink-muted)]"
                    >
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            runViewTransition(() => {
                              workspace.setSelectedFeedId(null);
                              workspace.setView("home");
                            })
                          }
                          className="lantern-press text-[var(--lantern-ink-muted)] hover:-translate-x-0.5 hover:text-[var(--lantern-ink-title)]"
                        >
                          ← 首页
                        </button>
                        <span>·</span>
                        <span>{workspace.activeArticle.author ?? "Lantern"}</span>
                      </div>
                      <span>
                        {workspace.visibleArticles.findIndex(
                          (a) => a.id === workspace.activeArticle?.id
                        ) + 1}{" "}
                        / {workspace.visibleArticles.length}
                      </span>
                    </div>

                    <h1
                      className="mb-4 font-semibold leading-[1.26] tracking-[-0.022em] text-[var(--lantern-ink-title)]"
                      style={{
                        fontFamily: "var(--lantern-font-display)",
                        fontSize: "calc(2.1rem * var(--p-scale))",
                        textWrap: "balance"
                      }}
                    >
                      {workspace.activeArticle.title}
                    </h1>

                    <p
                      data-lantern-meta="true"
                      className="mb-7 border-b-[0.5px] border-[var(--lantern-hairline)] pb-5 text-[13px] tabular-nums text-[var(--lantern-ink-muted)]"
                    >
                      {workspace.activeArticle.author ?? "Lantern"} ·{" "}
                      {formatRelativeAge(workspace.activeArticle.publishedAt)}
                    </p>

                    <div
                      className="space-y-5 text-[var(--lantern-ink-body)] [&_blockquote]:my-6 [&_blockquote]:border-l-2 [&_blockquote]:border-[var(--lantern-ink-title)] [&_blockquote]:pl-5 [&_blockquote]:text-[1.08em] [&_blockquote]:text-[var(--lantern-ink-title)] [&_code]:rounded [&_code]:bg-[var(--lantern-surface-soft)] [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[0.85em]"
                      style={{
                        fontFamily: "var(--lantern-font-body)",
                        fontSize: "calc(1.02rem * var(--p-scale))",
                        lineHeight: "var(--lantern-body-line-height)",
                        textWrap: "pretty"
                      }}
                      dangerouslySetInnerHTML={{
                        __html: sanitizeArticleHtml(
                          workspace.activeArticle.contentHtml ||
                            `<p>${workspace.activeArticle.summary}</p>`
                        )
                      }}
                    />
                  </article>
                ) : (
                  <EmptySkyState
                    onShowAllRead={() => {
                      workspace.setSelectedFeedId(null);
                      workspace.setView("all");
                    }}
                  />
                )}

                {/* Floating Minimal Frosted Reader Dock */}
                <div
                  data-lantern-region="toolbar"
                  className="lantern-dock-in lantern-glass-surface fixed bottom-6 left-1/2 z-30 inline-flex -translate-x-1/2 items-center gap-0.5 rounded-full border border-[var(--lantern-hairline-strong)] px-2 py-1.5 shadow-[var(--lantern-shadow-float)]"
                >
                  {workspace.activeArticle ? (
                    <>
                      <button
                        type="button"
                        aria-label="切换已读状态"
                        onClick={() => workspace.toggleRead(workspace.activeArticle!.id)}
                        className="lantern-press inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[12.5px] font-medium text-[var(--lantern-ink-muted)] hover:bg-[var(--lantern-surface-hover)] hover:text-[var(--lantern-ink-title)]"
                      >
                        <Check
                          key={workspace.activeArticle.isRead ? "read" : "unread"}
                          className={`h-3.5 w-3.5 shrink-0 ${
                            workspace.activeArticle.isRead ? "lantern-pop text-[var(--lantern-ink-title)]" : ""
                          }`}
                        />
                        {workspace.activeArticle.isRead ? "未读" : "已读"}
                      </button>
                      <button
                        type="button"
                        aria-label="切换朱印收藏"
                        aria-pressed={workspace.activeArticle.isStarred}
                        onClick={() => workspace.toggleStar(workspace.activeArticle!.id)}
                        className={`lantern-press inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[12.5px] font-medium hover:bg-[var(--lantern-surface-hover)] ${
                          workspace.activeArticle.isStarred
                            ? "text-[var(--lantern-seal)]"
                            : "text-[var(--lantern-ink-muted)] hover:text-[var(--lantern-ink-title)]"
                        }`}
                      >
                        <Star
                          key={workspace.activeArticle.isStarred ? "starred" : "unstarred"}
                          className={`h-3.5 w-3.5 shrink-0 ${
                            workspace.activeArticle.isStarred ? "lantern-pop" : ""
                          }`}
                          fill={workspace.activeArticle.isStarred ? "currentColor" : "none"}
                        />
                        收藏
                      </button>
                      <button
                        type="button"
                        aria-label={workspace.activeArticle.isArchived ? "取消归档" : "归档文章"}
                        aria-pressed={Boolean(workspace.activeArticle.isArchived)}
                        onClick={() => workspace.toggleArchive(workspace.activeArticle!.id)}
                        className={`lantern-press inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[12.5px] font-medium hover:bg-[var(--lantern-surface-hover)] ${
                          workspace.activeArticle.isArchived
                            ? "text-[var(--lantern-ink-title)]"
                            : "text-[var(--lantern-ink-muted)] hover:text-[var(--lantern-ink-title)]"
                        }`}
                      >
                        {workspace.activeArticle.isArchived ? (
                          <ArchiveRestore className="h-3.5 w-3.5 shrink-0" />
                        ) : (
                          <Archive className="h-3.5 w-3.5 shrink-0" />
                        )}
                        {workspace.activeArticle.isArchived ? "取消归档" : "归档"}
                      </button>
                      <span
                        aria-hidden="true"
                        className="mx-1 h-4 w-px bg-[var(--lantern-hairline)]"
                      />
                    </>
                  ) : null}

                  <button
                    type="button"
                    aria-label="打开排版设置"
                    onClick={() => setControlsOpen(true)}
                    className="lantern-press inline-flex h-8 items-center rounded-full px-3 text-[12.5px] font-medium text-[var(--lantern-ink-muted)] hover:bg-[var(--lantern-surface-hover)] hover:text-[var(--lantern-ink-title)]"
                  >
                    Aa
                  </button>

                  {workspace.activeArticle?.url ? (
                    <a
                      href={workspace.activeArticle.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="打开原文链接"
                      className="lantern-press inline-flex h-8 items-center rounded-full px-2.5 text-[var(--lantern-ink-muted)] hover:bg-[var(--lantern-surface-hover)] hover:text-[var(--lantern-ink-title)]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  ) : null}
                </div>
              </section>
              )}
            </ResizablePanel>

            {!isHomeView ? (
              <>
            <ResizableHandle className="hidden bg-[var(--lantern-hairline)] md:flex" />

            {/* RIGHT: Borderless Hairline Article Queue */}
            <ResizablePanel
              defaultSize="25%"
              minSize="20%"
              maxSize="36%"
              className="hidden md:block"
            >
              <aside
                data-lantern-region="timeline"
                className="flex h-full flex-col border-l border-[var(--lantern-hairline)] bg-[var(--lantern-canvas)]"
              >
                <div className="flex items-center justify-between border-b-[0.5px] border-[var(--lantern-hairline)] px-4 py-3.5">
                  <div className="flex items-center gap-3.5">
                    {(
                      [
                        { id: "unread", label: "未读" },
                        { id: "all", label: "全部" },
                        { id: "starred", label: "星标" }
                      ] as Array<{ id: SmartView; label: string }>
                    ).map((tab) => {
                      const active = workspace.view === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => runViewTransition(() => workspace.setView(tab.id))}
                          className={`lantern-press border-b-[1.5px] pb-0.5 text-[13px] font-medium ${
                            active
                              ? "border-[var(--lantern-ink-title)] text-[var(--lantern-ink-title)]"
                              : "border-transparent text-[var(--lantern-ink-muted)] hover:text-[var(--lantern-ink-title)]"
                          }`}
                        >
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label="切换极简列表视图"
                      aria-pressed={workspace.timelineLayout === "list"}
                      onClick={() =>
                        runViewTransition(() => workspace.setTimelineLayout("list"))
                      }
                      className={`lantern-press grid h-7 w-7 place-items-center rounded-lg ${
                        workspace.timelineLayout === "list"
                          ? "bg-[var(--lantern-surface-active)] text-[var(--lantern-ink-title)]"
                          : "text-[var(--lantern-ink-muted)] hover:bg-[var(--lantern-surface-hover)] hover:text-[var(--lantern-ink-title)]"
                      }`}
                    >
                      <List className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label="切换画册卡片视图"
                      aria-pressed={workspace.timelineLayout === "card"}
                      onClick={() =>
                        runViewTransition(() => workspace.setTimelineLayout("card"))
                      }
                      className={`lantern-press grid h-7 w-7 place-items-center rounded-lg ${
                        workspace.timelineLayout === "card"
                          ? "bg-[var(--lantern-surface-active)] text-[var(--lantern-ink-title)]"
                          : "text-[var(--lantern-ink-muted)] hover:bg-[var(--lantern-surface-hover)] hover:text-[var(--lantern-ink-title)]"
                      }`}
                    >
                      <LayoutGrid className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="border-b-[0.5px] border-[var(--lantern-hairline)] px-3 py-2">
                  <label className="flex items-center gap-2 rounded-lg bg-[var(--lantern-surface-soft)] px-2.5 py-1.5 text-[12px] text-[var(--lantern-ink-muted)]">
                    <Search className="h-3.5 w-3.5 shrink-0" />
                    <input
                      type="search"
                      aria-label="搜索时间线文章"
                      placeholder="搜索当前队列…"
                      value={timelineQuery}
                      onChange={(e) => setTimelineQuery(e.target.value)}
                      className="w-full bg-transparent text-[12px] text-[var(--lantern-ink-title)] placeholder:text-[var(--lantern-ink-muted)] outline-none"
                    />
                  </label>
                </div>

                <div
                  data-lantern-layout={workspace.timelineLayout}
                  className={`flex-1 overflow-y-auto px-2.5 py-2 ${
                    workspace.timelineLayout === "card" ? "space-y-2.5 px-3 py-3" : ""
                  }`}
                >
                  {filteredTimelineArticles.length === 0 ? (
                    <p className="px-3 py-8 text-center text-[12.5px] text-[var(--lantern-ink-muted)]">
                      当前视图已清空
                    </p>
                  ) : (
                    filteredTimelineArticles.map((item, idx) => {
                      const selected = workspace.activeArticle?.id === item.id;
                      const showCoverSlot = workspace.showCovers;

                      if (workspace.timelineLayout === "card") {
                        return (
                          <div key={item.id} className="group relative">
                            <button
                              type="button"
                              data-lantern-article-id={item.id}
                              data-selected={selected ? "true" : "false"}
                              data-read={item.isRead ? "true" : "false"}
                              data-archived={item.isArchived ? "true" : "false"}
                              onClick={() => workspace.selectArticle(item.id)}
                              className={`lantern-card-interactive block w-full rounded-xl border-[0.5px] p-3.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-[var(--lantern-ink-title)] ${
                                selected
                                  ? "border-[var(--lantern-hairline-strong)] bg-[var(--lantern-surface-active)]"
                                  : "border-[var(--lantern-hairline)] bg-[var(--lantern-surface-soft)] hover:border-[var(--lantern-hairline-strong)]"
                              }`}
                            >
                              {showCoverSlot ? (
                                item.thumbnailUrl ? (
                                  <img
                                    src={item.thumbnailUrl}
                                    alt=""
                                    className="mb-3 h-28 w-full rounded-lg bg-transparent object-contain"
                                  />
                                ) : (
                                  <div
                                    data-lantern-monogram="true"
                                    aria-hidden="true"
                                    className="mb-3 grid h-[52px] w-[52px] place-items-center rounded-[3px] border-[0.5px] border-[var(--lantern-hairline-strong)] bg-transparent text-[18px] font-semibold text-[var(--lantern-ink-title)]"
                                    style={{ fontFamily: "var(--lantern-font-display)" }}
                                  >
                                    {getTitleInitial(item.title)}
                                  </div>
                                )
                              ) : null}
                              <div
                                data-lantern-meta="true"
                                className="mb-1.5 flex items-center justify-between gap-2 text-[11px] tabular-nums"
                              >
                                <span className="font-mono text-[var(--lantern-ink-muted)]">
                                  {formatRelativeAge(item.publishedAt)}
                                </span>
                                <span
                                  className={`truncate font-medium ${
                                    item.isStarred
                                      ? "text-[var(--lantern-ink-title)]"
                                      : "text-[var(--lantern-ink-muted)]"
                                  }`}
                                >
                                  {item.author ?? "Lantern"}
                                </span>
                              </div>
                              <div
                                className={`line-clamp-2 text-[15px] leading-[1.42] ${
                                  item.isRead
                                    ? "font-normal text-[var(--lantern-ink-muted)]"
                                    : "font-semibold text-[var(--lantern-ink-title)]"
                                }`}
                                style={{ fontFamily: "var(--lantern-font-display)" }}
                              >
                                {item.title}
                              </div>
                              <div className="mt-1.5 line-clamp-2 text-[12px] leading-[1.55] text-[var(--lantern-ink-muted)]">
                                {item.summary}
                              </div>
                            </button>
                            <button
                              type="button"
                              aria-label={item.isArchived ? `取消归档 ${item.title}` : `归档 ${item.title}`}
                              onClick={() => workspace.toggleArchive(item.id)}
                              className="lantern-press absolute right-2.5 bottom-2.5 grid h-6 w-6 place-items-center rounded-md text-[var(--lantern-ink-muted)] opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 hover:bg-[var(--lantern-surface-hover)] hover:text-[var(--lantern-ink-title)]"
                            >
                              {item.isArchived ? (
                                <ArchiveRestore className="h-3.5 w-3.5" />
                              ) : (
                                <Archive className="h-3.5 w-3.5" />
                              )}
                            </button>
                          </div>
                        );
                      }

                      return (
                        <div key={item.id} className="group relative">
                          <button
                            type="button"
                            data-lantern-article-id={item.id}
                            data-selected={selected ? "true" : "false"}
                            data-read={item.isRead ? "true" : "false"}
                            data-archived={item.isArchived ? "true" : "false"}
                            onClick={() => workspace.selectArticle(item.id)}
                            className={`lantern-row-interactive relative grid w-full gap-3 rounded-[10px] py-3.5 pr-8 pl-5 text-left outline-none focus-visible:ring-2 focus-visible:ring-[var(--lantern-ink-title)] ${
                              showCoverSlot
                                ? "grid-cols-[minmax(0,1fr)_52px]"
                                : "grid-cols-[minmax(0,1fr)]"
                            } ${
                              selected
                                ? "bg-[var(--lantern-surface-active)]"
                                : "hover:bg-[var(--lantern-surface-hover)]"
                            } ${
                              idx > 0 && !selected
                                ? "border-t-[0.5px] border-[var(--lantern-hairline)]"
                                : ""
                            }`}
                          >
                            {!item.isRead ? (
                              <span
                                data-lantern-unread-dot="true"
                                aria-hidden="true"
                                className="absolute top-5 left-2 h-[6px] w-[6px] rounded-full bg-[var(--lantern-seal)]"
                              />
                            ) : null}

                            <div className="min-w-0">
                              <div
                                data-lantern-meta="true"
                                className="mb-1 flex items-center justify-between gap-2 text-[11.5px] tabular-nums"
                              >
                                <span
                                  className={`truncate font-medium ${
                                    item.isStarred
                                      ? "text-[var(--lantern-ink-title)]"
                                      : "text-[var(--lantern-ink-muted)]"
                                  }`}
                                >
                                  {item.author ?? "Lantern"}
                                </span>
                                <span className="shrink-0 font-mono text-[var(--lantern-ink-muted)]">
                                  {formatRelativeAge(item.publishedAt)}
                                </span>
                              </div>
                              <div
                                className={`line-clamp-2 text-[14.5px] leading-[1.46] ${
                                  item.isRead
                                    ? "font-normal text-[var(--lantern-ink-muted)]"
                                    : "font-semibold text-[var(--lantern-ink-title)]"
                                }`}
                                style={{ fontFamily: "var(--lantern-font-display)" }}
                              >
                                {item.title}
                              </div>
                              <div className="mt-1 truncate text-[12.5px] text-[var(--lantern-ink-muted)]">
                                {item.summary}
                              </div>
                            </div>

                            {showCoverSlot ? (
                              item.thumbnailUrl ? (
                                <img
                                  src={item.thumbnailUrl}
                                  alt=""
                                  className="h-[52px] w-[52px] shrink-0 self-center rounded-xl bg-transparent object-contain"
                                />
                              ) : (
                                <span
                                  data-lantern-monogram="true"
                                  aria-hidden="true"
                                  className="grid h-[52px] w-[52px] shrink-0 self-center place-items-center rounded-[3px] border-[0.5px] border-[var(--lantern-hairline-strong)] bg-transparent text-[18px] font-semibold text-[var(--lantern-ink-title)]"
                                  style={{ fontFamily: "var(--lantern-font-display)" }}
                                >
                                  {getTitleInitial(item.title)}
                                </span>
                              )
                            ) : null}
                          </button>
                          <button
                            type="button"
                            aria-label={item.isArchived ? `取消归档 ${item.title}` : `归档 ${item.title}`}
                            onClick={() => workspace.toggleArchive(item.id)}
                            className="lantern-press absolute right-1.5 bottom-2 grid h-6 w-6 place-items-center rounded-md text-[var(--lantern-ink-muted)] opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 hover:bg-[var(--lantern-surface-hover)] hover:text-[var(--lantern-ink-title)]"
                          >
                            {item.isArchived ? (
                              <ArchiveRestore className="h-3.5 w-3.5" />
                            ) : (
                              <Archive className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </aside>
            </ResizablePanel>
              </>
            ) : null}
          </ResizablePanelGroup>
        </div>
      )}

      <ReadingControlsDrawer
        open={controlsOpen}
        onClose={() => setControlsOpen(false)}
        preset={workspace.preset}
        onChangePreset={workspace.setPreset}
        colorScheme={workspace.colorScheme}
        resolvedTheme={resolvedTheme}
        onChangeColorScheme={workspace.setColorScheme}
        glassBlur={workspace.glassBlur}
        onChangeGlassBlur={workspace.setGlassBlur}
        glassOpacity={workspace.glassOpacity}
        onChangeGlassOpacity={workspace.setGlassOpacity}
        readingMeasure={workspace.readingMeasure}
        onChangeReadingMeasure={workspace.setReadingMeasure}
        onResetAppearance={workspace.resetAppearance}
        bodyFont={workspace.bodyFont}
        onChangeBodyFont={workspace.setBodyFont}
        fontScale={workspace.fontScale}
        onChangeFontScale={workspace.setFontScale}
        hideUnreadBadges={workspace.hideUnreadBadges}
        onChangeHideUnreadBadges={workspace.setHideUnreadBadges}
        timelineLayout={workspace.timelineLayout}
        onChangeTimelineLayout={workspace.setTimelineLayout}
        showCovers={workspace.showCovers}
        onChangeShowCovers={workspace.setShowCovers}
        snippets={workspace.snippets}
        onAddSnippet={workspace.addSnippet}
        onToggleSnippet={workspace.toggleSnippet}
        onUpdateSnippetCss={workspace.updateSnippetCss}
        onRemoveSnippet={workspace.removeSnippet}
        proxyConfig={proxyConfig}
        onSaveProxyConfig={(next) => setProxyConfig(saveProxyConfig(next))}
        onClearProxyConfig={() => setProxyConfig(clearProxyConfig())}
        onRefreshAll={() => void workspace.refreshAllFeeds()}
        isRefreshing={workspace.isRefreshing}
        feedErrorCount={feedErrorCount}
      />

      <CommandPalette
        open={commandOpen}
        onOpenChange={setCommandOpen}
        feeds={workspace.feeds}
        articles={workspace.articles}
        onSelectView={(nextView) =>
          runViewTransition(() => {
            workspace.setSelectedFeedId(null);
            workspace.setView(nextView);
          })
        }
        onSelectFeed={(feedId) =>
          runViewTransition(() => {
            workspace.setSelectedFeedId(feedId);
            workspace.setView("all");
          })
        }
        onSelectArticle={(articleId) =>
          runViewTransition(() => {
            workspace.setSelectedFeedId(null);
            workspace.setView("all");
            workspace.selectArticle(articleId);
          })
        }
        onOpenControls={() => setControlsOpen(true)}
        onOpenImport={() => setAddFeedOpen(true)}
        onRefreshAll={() => void workspace.refreshAllFeeds()}
        onChangeColorScheme={workspace.setColorScheme}
        onChangePreset={workspace.setPreset}
      />

      <Dialog open={addFeedOpen} onOpenChange={setAddFeedOpen}>
        <DialogContent className="bg-[var(--lantern-canvas)] sm:max-w-lg">
          <DialogHeader>
            <DialogTitle
              className="text-lg font-semibold text-[var(--lantern-ink-title)]"
              style={{ fontFamily: "var(--lantern-font-display)" }}
            >
              添加订阅或导入 OPML
            </DialogTitle>
            <DialogDescription className="text-[13px] text-[var(--lantern-ink-muted)]">
              粘贴 OPML XML 或以 http(s)://、rsshub:// 开头的订阅地址。
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddFeedSubmit} className="space-y-3">
            <textarea
              aria-label="添加订阅输入"
              value={feedInput}
              onChange={(e) => setFeedInput(e.target.value)}
              rows={4}
              placeholder={"rsshub://sspai/matrix\nhttps://example.com/feed.xml"}
              className="w-full rounded-xl border border-[var(--lantern-hairline-strong)] bg-[var(--lantern-surface-soft)] p-3 font-mono text-xs text-[var(--lantern-ink-title)] outline-none focus:border-[var(--lantern-ink-title)]"
            />
            {feedError ? (
              <p role="alert" className="text-xs text-[var(--lantern-seal)]">
                {feedError}
              </p>
            ) : null}
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setAddFeedOpen(false)}
              >
                取消
              </Button>
              <Button type="submit" size="sm" className="rounded-full">
                添加到天幕
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function App({
  ports,
  initialFeeds,
  initialArticles,
  initialSnippets,
  search
}: {
  ports: LanternPorts;
  initialFeeds?: readonly Feed[];
  initialArticles?: readonly Article[];
  initialSnippets?: readonly ThemeSnippet[];
  search?: string;
}) {
  return (
    <LanternProvider ports={ports}>
      <LanternShell
        initialFeeds={initialFeeds}
        initialArticles={initialArticles}
        initialSnippets={initialSnippets}
        search={search}
      />
    </LanternProvider>
  );
}
