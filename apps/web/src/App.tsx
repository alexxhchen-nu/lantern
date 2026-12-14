import { useEffect, useRef, useState, type ChangeEvent } from "react";
import type { Article, Feed, Group, ThemeSnippet } from "@lantern/protocol";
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
  ArrowLeft,
  ArrowUpRight,
  CalendarDays,
  Check,
  ChevronRight,
  Compass,
  Copy,
  Download,
  ExternalLink,
  Folder,
  FolderOpen,
  FolderPlus,
  Inbox,
  LayoutGrid,
  List,
  ListFilter,
  MoreHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Settings2,
  SlidersHorizontal,
  Star,
  Trash2,
  Upload,
  UserMinus
} from "lucide-react";
import { SnippetHost } from "./components/SnippetHost";
import { WelcomeGallery } from "./components/WelcomeGallery";
import { EmptySkyState } from "./components/EmptySkyState";
import { HomeSkyView } from "./components/HomeSkyView";
import { FeedLogo } from "./components/FeedLogo";
import { LanternMark } from "./components/LanternMark";
import { ReadingControlsDrawer } from "./components/ReadingControlsDrawer";
import { ActionRulesDialog } from "./components/ActionRulesDialog";
import { CommandPalette } from "./components/CommandPalette";
import { runViewTransition } from "./lib/motion";
import { getTitleInitial } from "./lib/monogram";
import { readFileText } from "./lib/read-file-text";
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

function formatPublishedDate(ts: number): string {
  try {
    return new Intl.DateTimeFormat("zh-CN", {
      year: "numeric",
      month: "long",
      day: "numeric"
    }).format(new Date(ts));
  } catch {
    return new Date(ts).toISOString().slice(0, 10);
  }
}

function triggerOpmlDownload(xml: string): void {
  if (typeof window === "undefined" || typeof Blob === "undefined") return;
  if (typeof URL === "undefined" || typeof URL.createObjectURL !== "function") return;
  try {
    const blob = new Blob([xml], { type: "text/xml;charset=utf-8" });
    const href = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = href;
    link.download = `lantern-subscriptions-${new Date().toISOString().slice(0, 10)}.opml`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(href);
  } catch {
    // Ignore download failures in constrained environments
  }
}

function LanternShell({
  initialGroups = [],
  initialFeeds = [],
  initialArticles = [],
  initialSnippets = [],
  search
}: {
  initialGroups?: readonly Group[];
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
    groups: initialGroups,
    feeds: initialFeeds,
    articles: initialArticles,
    snippets: initialSnippets,
    initialAppearance,
    rsshubInstance: proxyConfig.rsshubInstance
  });

  const resolvedTheme = resolveColorScheme(workspace.colorScheme, systemPrefersDark);

  const [controlsOpen, setControlsOpen] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [addFeedOpen, setAddFeedOpen] = useState(false);
  const [manageMode, setManageMode] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [timelineCollapsed, setTimelineCollapsed] = useState(false);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [newGroupName, setNewGroupName] = useState("");
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null);
  const [editingGroupName, setEditingGroupName] = useState("");
  const [editingFeedId, setEditingFeedId] = useState<string | null>(null);
  const [editingFeedTitle, setEditingFeedTitle] = useState("");
  const [confirmUnsubFeedId, setConfirmUnsubFeedId] = useState<string | null>(null);
  const [dockMenuOpen, setDockMenuOpen] = useState(false);
  const [dockUnsubConfirm, setDockUnsubConfirm] = useState(false);
  const [sealHaloPulse, setSealHaloPulse] = useState<{ read: number; star: number }>({
    read: 0,
    star: 0
  });
  const [statusToast, setStatusToast] = useState<string | null>(null);
  const [timelineQuery, setTimelineQuery] = useState("");
  const [feedInput, setFeedInput] = useState("");
  const [feedError, setFeedError] = useState<string | null>(null);
  const readerScrollRef = useRef<HTMLElement | null>(null);
  const opmlFileInputRef = useRef<HTMLInputElement | null>(null);

  const flashNotice = (msg: string) => {
    setStatusToast(msg);
  };

  useEffect(() => {
    if (!statusToast) return;
    const timer = window.setTimeout(() => setStatusToast(null), 2400);
    return () => window.clearTimeout(timer);
  }, [statusToast]);

  // Reset reader scroll position & transient dock menu when switching articles
  useEffect(() => {
    if (readerScrollRef.current) {
      readerScrollRef.current.scrollTop = 0;
    }
    setDockMenuOpen(false);
    setDockUnsubConfirm(false);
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
      } else if (event.key === "[") {
        event.preventDefault();
        setSidebarCollapsed((prev) => !prev);
      } else if (
        event.key === "]" &&
        (workspace.selectedFeedId !== null || workspace.view !== "home")
      ) {
        event.preventDefault();
        setTimelineCollapsed((prev) => !prev);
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

  const handleOpmlFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const text = await readFileText(file);
      let added = 0;
      runViewTransition(() => {
        added = workspace.importSubscriptions(text);
      });
      if (added === 0) {
        setFeedInput(text);
        setFeedError("未识别到有效的 OPML 订阅源，请确认文件内容。");
        return;
      }
      setFeedError(null);
      setFeedInput("");
      setAddFeedOpen(false);
      flashNotice(`已从 ${file.name} 导入 ${added} 个订阅源`);
      if (proxyConfig.proxyUrl && proxyConfig.proxyToken) {
        void workspace.refreshAllFeeds();
      }
    } catch {
      setFeedError("读取文件失败，请重试或直接粘贴 OPML 内容。");
    }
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
  const knownGroupIds = new Set(workspace.groups.map((g) => g.id));
  const sortedGroups = [...workspace.groups].sort((a, b) => a.sortOrder - b.sortOrder);
  const ungroupedFeeds = workspace.feeds.filter(
    (f) => !f.groupId || !knownGroupIds.has(f.groupId)
  );
  const activeChannel = workspace.activeArticle
    ? workspace.feeds.find((f) => f.id === workspace.activeArticle?.feedId) ?? null
    : null;

  const handleExportOpml = () => {
    const xml = workspace.exportSubscriptionsToOpml();
    triggerOpmlDownload(xml);
    flashNotice("已导出 OPML 2.0 订阅备份");
  };

  const renderSidebarFeedItem = (feed: Feed) => {
    const feedUnread = workspace.articles.filter(
      (a) => a.feedId === feed.id && !a.isRead && !a.isArchived
    ).length;
    const feedSync = workspace.feedSyncStatus[feed.id];
    const active = workspace.selectedFeedId === feed.id;
    const isConfirmUnsub = confirmUnsubFeedId === feed.id;
    const isEditing = editingFeedId === feed.id;

    if (!manageMode) {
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
          <span className="flex min-w-0 items-center gap-2">
            <FeedLogo
              title={feed.title}
              siteUrl={feed.siteUrl}
              rawUrl={feed.rawUrl}
              size="sm"
            />
            <span className="truncate">{feed.title}</span>
          </span>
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
    }

    return (
      <div
        key={feed.id}
        data-lantern-manage-feed={feed.id}
        className="space-y-2 rounded-xl border-[0.5px] border-[var(--lantern-hairline-strong)] bg-[var(--lantern-canvas)] p-2.5"
      >
        {isEditing ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              workspace.renameFeed(feed.id, editingFeedTitle);
              setEditingFeedId(null);
            }}
            className="flex items-center gap-1"
          >
            <input
              type="text"
              aria-label={`编辑订阅名称 ${feed.title}`}
              value={editingFeedTitle}
              onChange={(e) => setEditingFeedTitle(e.target.value)}
              className="min-w-0 flex-1 rounded-md border-[0.5px] border-[var(--lantern-hairline-strong)] bg-[var(--lantern-surface-soft)] px-2 py-1 text-[12px] text-[var(--lantern-ink-title)] outline-none"
            />
            <button
              type="submit"
              aria-label={`保存订阅名称 ${feed.title}`}
              className="lantern-press shrink-0 rounded-md bg-[var(--primary)] px-2 py-1 text-[11.5px] font-medium text-[var(--primary-foreground)]"
            >
              保存
            </button>
          </form>
        ) : (
          <div className="flex items-center gap-2">
            <FeedLogo
              title={feed.title}
              siteUrl={feed.siteUrl}
              rawUrl={feed.rawUrl}
              size="sm"
            />
            <span
              title={feed.title}
              className="min-w-0 flex-1 truncate text-[12.5px] font-semibold text-[var(--lantern-ink-title)]"
            >
              {feed.title}
            </span>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 text-[11.5px]">
          <span className="shrink-0 text-[var(--lantern-ink-muted)]">分组</span>
          <select
            aria-label={`调整 ${feed.title} 分组`}
            value={feed.groupId && knownGroupIds.has(feed.groupId) ? feed.groupId : ""}
            onChange={(e) => workspace.assignFeedGroup(feed.id, e.target.value || null)}
            className="min-w-0 flex-1 rounded-md border-[0.5px] border-[var(--lantern-hairline)] bg-[var(--lantern-surface-soft)] px-1.5 py-1 text-[11.5px] text-[var(--lantern-ink-title)] outline-none"
          >
            <option value="">未分组</option>
            {sortedGroups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between gap-1.5 border-t-[0.5px] border-[var(--lantern-hairline)] pt-1.5">
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label={`刷新 ${feed.title}`}
              title="刷新订阅"
              onClick={() => void workspace.refreshFeed(feed.id)}
              className="lantern-press grid h-6 w-6 place-items-center rounded-md text-[var(--lantern-ink-muted)] hover:bg-[var(--lantern-surface-hover)] hover:text-[var(--lantern-ink-title)]"
            >
              <RefreshCw className="lantern-icon-snap h-3 w-3" />
            </button>
            <button
              type="button"
              aria-label={`重命名 ${feed.title}`}
              title="重命名"
              onClick={() => {
                setEditingFeedId(feed.id);
                setEditingFeedTitle(feed.title);
              }}
              className="lantern-press grid h-6 w-6 place-items-center rounded-md text-[var(--lantern-ink-muted)] hover:bg-[var(--lantern-surface-hover)] hover:text-[var(--lantern-ink-title)]"
            >
              <Pencil className="lantern-icon-snap h-3 w-3" />
            </button>
          </div>
          <button
            type="button"
            aria-label={isConfirmUnsub ? `确认退订 ${feed.title}` : `取消订阅 ${feed.title}`}
            onClick={() => {
              if (!isConfirmUnsub) {
                setConfirmUnsubFeedId(feed.id);
                return;
              }
              workspace.removeFeed(feed.id);
              setConfirmUnsubFeedId(null);
              flashNotice(`已退订 ${feed.title}`);
            }}
            className={`lantern-press inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2 py-0.5 text-[11.5px] font-medium ${
              isConfirmUnsub
                ? "bg-[var(--primary)] text-[var(--primary-foreground)]"
                : "border-[0.5px] border-[var(--lantern-hairline-strong)] text-[var(--lantern-ink-title)] hover:bg-[var(--lantern-surface-hover)]"
            }`}
          >
            <UserMinus className="lantern-icon-snap h-3 w-3" />
            {isConfirmUnsub ? "确认退订" : "取消订阅"}
          </button>
        </div>
      </div>
    );
  };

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
        <div className="relative h-screen w-full overflow-hidden">
          {sidebarCollapsed ? (
            <button
              type="button"
              aria-label="展开左侧栏"
              title="展开左侧栏 ([)"
              onClick={() => setSidebarCollapsed(false)}
              className="lantern-press absolute top-4 left-3 z-30 hidden h-8 w-8 place-items-center rounded-lg border-[0.5px] border-[var(--lantern-hairline)] bg-[var(--lantern-canvas)]/90 text-[var(--lantern-ink-muted)] shadow-xs hover:border-[var(--lantern-hairline-strong)] hover:bg-[var(--lantern-surface-hover)] hover:text-[var(--lantern-ink-title)] md:grid"
            >
              <PanelLeftOpen className="lantern-icon-snap h-4 w-4" />
            </button>
          ) : null}
          {!isHomeView && timelineCollapsed ? (
            <button
              type="button"
              aria-label="展开右侧队列"
              title="展开右侧队列 (])"
              onClick={() => setTimelineCollapsed(false)}
              className="lantern-press absolute top-4 right-3 z-30 hidden h-8 w-8 place-items-center rounded-lg border-[0.5px] border-[var(--lantern-hairline)] bg-[var(--lantern-canvas)]/90 text-[var(--lantern-ink-muted)] shadow-xs hover:border-[var(--lantern-hairline-strong)] hover:bg-[var(--lantern-surface-hover)] hover:text-[var(--lantern-ink-title)] md:grid"
            >
              <PanelRightOpen className="lantern-icon-snap h-4 w-4" />
            </button>
          ) : null}
          <ResizablePanelGroup orientation="horizontal" className="h-full w-full">
            {/* LEFT: Quiet Museum Sidebar (18%, collapsible) */}
            {!sidebarCollapsed ? (
              <>
            <ResizablePanel
              defaultSize="18%"
              minSize="14%"
              maxSize="26%"
              className="hidden md:block"
            >
              <aside
                data-lantern-region="sidebar"
                className="flex h-full flex-col border-r-[0.5px] border-[var(--lantern-hairline)] bg-[var(--lantern-surface-soft)] px-3.5 py-4"
              >
                <div className="mb-5 flex items-center justify-between px-2">
                  <div className="flex items-center gap-2">
                    <LanternMark
                      size={22}
                      className="shrink-0 rounded-[5.5px] shadow-[0_1px_2px_rgba(14,20,40,0.18)]"
                    />
                    <span
                      className="text-[15.5px] font-semibold tracking-tight text-[var(--lantern-ink-title)]"
                      style={{ fontFamily: "var(--lantern-font-display)" }}
                    >
                      Lantern
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label="打开命令面板"
                      title="搜索 ⌘K"
                      onClick={() => setCommandOpen(true)}
                      className="lantern-press grid h-7 w-7 place-items-center rounded-lg text-[var(--lantern-ink-muted)] hover:bg-[var(--lantern-surface-hover)] hover:text-[var(--lantern-ink-title)]"
                    >
                      <Search className="lantern-icon-snap h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label="收起左侧栏"
                      title="收起左侧栏 ([)"
                      onClick={() => setSidebarCollapsed(true)}
                      className="lantern-press hidden h-7 w-7 place-items-center rounded-lg text-[var(--lantern-ink-muted)] hover:bg-[var(--lantern-surface-hover)] hover:text-[var(--lantern-ink-title)] md:grid"
                    >
                      <PanelLeftClose className="lantern-icon-snap h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mb-5">
                  <p className="px-2.5 pb-1.5 text-[11.5px] font-medium text-[var(--lantern-ink-muted)]">
                    视图
                  </p>
                  <nav className="space-y-0.5">
                    {(
                      [
                        { id: "home", label: "首页", count: null, Icon: Compass },
                        { id: "unread", label: "全部未读", count: workspace.unreadCount, Icon: Inbox },
                        {
                          id: "today",
                          label: "今日精选",
                          count: activeNonArchivedArticles.length,
                          Icon: CalendarDays
                        },
                        { id: "starred", label: "星标", count: workspace.starredCount, Icon: Star }
                      ] as const
                    ).map((item) => {
                      const active =
                        workspace.selectedFeedId === null && workspace.view === item.id;
                      const ItemIcon = item.Icon;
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
                          <span className="flex items-center gap-2">
                            <ItemIcon
                              className={`lantern-icon-snap h-3.5 w-3.5 shrink-0 ${
                                active
                                  ? "text-[var(--lantern-seal)]"
                                  : "text-[var(--lantern-ink-muted)]"
                              }`}
                            />
                            <span>{item.label}</span>
                          </span>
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

                <div className="flex min-h-0 flex-1 flex-col">
                  <div className="flex items-center justify-between gap-2 px-2 pb-1.5">
                    <p className="whitespace-nowrap text-[11.5px] font-medium text-[var(--lantern-ink-muted)]">
                      我的天幕
                    </p>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        aria-label="导出 OPML"
                        title="导出 OPML 2.0"
                        onClick={handleExportOpml}
                        className="lantern-press grid h-6 w-6 place-items-center rounded-md text-[var(--lantern-ink-muted)] hover:bg-[var(--lantern-surface-hover)] hover:text-[var(--lantern-ink-title)]"
                      >
                        <Download className="lantern-icon-snap h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label="管理订阅源"
                        aria-pressed={manageMode}
                        onClick={() => {
                          setManageMode((prev) => !prev);
                          setConfirmUnsubFeedId(null);
                          setEditingFeedId(null);
                          setEditingGroupId(null);
                        }}
                        className={`lantern-press inline-flex h-6 shrink-0 items-center gap-1 whitespace-nowrap rounded-full border-[0.5px] px-2 text-[11px] font-medium ${
                          manageMode
                            ? "border-[var(--lantern-ink-title)] bg-[var(--primary)] text-[var(--primary-foreground)]"
                            : "border-[var(--lantern-hairline-strong)] text-[var(--lantern-ink-title)] hover:bg-[var(--lantern-surface-hover)]"
                        }`}
                      >
                        {manageMode ? (
                          <Check className="lantern-icon-snap h-3 w-3 shrink-0" />
                        ) : (
                          <SlidersHorizontal className="lantern-icon-snap h-3 w-3 shrink-0" />
                        )}
                        <span>{manageMode ? "完成" : "管理"}</span>
                      </button>
                    </div>
                  </div>

                  {manageMode ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const created = workspace.createGroup(newGroupName);
                        if (created) {
                          setNewGroupName("");
                          flashNotice(`已新建分组「${created.name}」`);
                        }
                      }}
                      className="mb-2 flex items-center gap-1 px-1"
                    >
                      <input
                        type="text"
                        aria-label="新建分组名称"
                        placeholder="新建分组名称…"
                        value={newGroupName}
                        onChange={(e) => setNewGroupName(e.target.value)}
                        className="min-w-0 flex-1 rounded-lg border-[0.5px] border-[var(--lantern-hairline-strong)] bg-[var(--lantern-canvas)] px-2 py-1 text-[12px] text-[var(--lantern-ink-title)] outline-none"
                      />
                      <button
                        type="submit"
                        aria-label="添加分组"
                        className="lantern-press inline-flex items-center gap-1 rounded-lg bg-[var(--primary)] px-2 py-1 text-[11.5px] font-medium text-[var(--primary-foreground)]"
                      >
                        <FolderPlus className="lantern-icon-snap h-3 w-3" />
                        添加
                      </button>
                    </form>
                  ) : null}

                  <nav className="min-h-0 flex-1 space-y-2.5 overflow-y-auto pr-0.5">
                    {sortedGroups.map((group) => {
                      const groupFeeds = workspace.feeds.filter((f) => f.groupId === group.id);
                      const isCollapsed = Boolean(collapsedGroups[group.id]);
                      const isEditingGroup = editingGroupId === group.id;

                      return (
                        <div key={group.id} data-lantern-group-id={group.id} className="space-y-0.5">
                          <div className="flex items-center justify-between gap-1 px-1.5 py-0.5 text-[11.5px] text-[var(--lantern-ink-muted)]">
                            {isEditingGroup ? (
                              <form
                                onSubmit={(e) => {
                                  e.preventDefault();
                                  workspace.renameGroup(group.id, editingGroupName);
                                  setEditingGroupId(null);
                                }}
                                className="flex flex-1 items-center gap-1"
                              >
                                <input
                                  type="text"
                                  aria-label={`编辑分组名称 ${group.name}`}
                                  value={editingGroupName}
                                  onChange={(e) => setEditingGroupName(e.target.value)}
                                  className="min-w-0 flex-1 rounded border-[0.5px] border-[var(--lantern-hairline-strong)] bg-[var(--lantern-canvas)] px-1.5 py-0.5 text-[11.5px] text-[var(--lantern-ink-title)] outline-none"
                                />
                                <button
                                  type="submit"
                                  aria-label={`保存分组 ${group.name}`}
                                  className="rounded bg-[var(--primary)] px-1.5 py-0.5 text-[11px] text-[var(--primary-foreground)]"
                                >
                                  保存
                                </button>
                              </form>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  aria-expanded={!isCollapsed}
                                  onClick={() =>
                                    setCollapsedGroups((prev) => ({
                                      ...prev,
                                      [group.id]: !isCollapsed
                                    }))
                                  }
                                  className="lantern-press flex min-w-0 items-center gap-1 text-left font-medium text-[var(--lantern-ink-muted)] hover:text-[var(--lantern-ink-title)]"
                                >
                                  <ChevronRight
                                    className={`h-3 w-3 shrink-0 transition-transform ${
                                      isCollapsed ? "" : "rotate-90"
                                    }`}
                                  />
                                  {isCollapsed ? (
                                    <Folder className="lantern-icon-snap h-3 w-3 shrink-0" />
                                  ) : (
                                    <FolderOpen className="lantern-icon-snap h-3 w-3 shrink-0" />
                                  )}
                                  <span className="truncate">{group.name}</span>
                                  <span className="tabular-nums text-[11px] opacity-75">
                                    {groupFeeds.length}
                                  </span>
                                </button>
                                {manageMode ? (
                                  <div className="flex shrink-0 items-center gap-1">
                                    <button
                                      type="button"
                                      aria-label={`重命名分组 ${group.name}`}
                                      onClick={() => {
                                        setEditingGroupId(group.id);
                                        setEditingGroupName(group.name);
                                      }}
                                      className="lantern-press rounded p-0.5 hover:text-[var(--lantern-ink-title)]"
                                    >
                                      <Pencil className="lantern-icon-snap h-3 w-3" />
                                    </button>
                                    <button
                                      type="button"
                                      aria-label={`删除分组 ${group.name}`}
                                      onClick={() => {
                                        workspace.deleteGroup(group.id);
                                        flashNotice(`已删除分组「${group.name}」`);
                                      }}
                                      className="lantern-press rounded p-0.5 hover:text-[var(--lantern-ink-title)]"
                                    >
                                      <Trash2 className="lantern-icon-snap h-3 w-3" />
                                    </button>
                                  </div>
                                ) : null}
                              </>
                            )}
                          </div>

                          {!isCollapsed ? (
                            <div className="space-y-1 pl-1">
                              {groupFeeds.map((feed) => renderSidebarFeedItem(feed))}
                            </div>
                          ) : null}
                        </div>
                      );
                    })}

                    {ungroupedFeeds.length > 0 ? (
                      <div className="space-y-1">
                        {sortedGroups.length > 0 ? (
                          <p className="px-2 pt-1 text-[11.5px] font-medium text-[var(--lantern-ink-muted)]">
                            未分组
                          </p>
                        ) : null}
                        {ungroupedFeeds.map((feed) => renderSidebarFeedItem(feed))}
                      </div>
                    ) : null}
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
                    <Plus className="lantern-icon-snap h-3.5 w-3.5" />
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
                        className={`lantern-icon-snap h-3.5 w-3.5 ${workspace.isRefreshing ? "animate-spin" : ""}`}
                      />
                    </button>
                    <button
                      type="button"
                      aria-label="打开降噪规则"
                      title="声明式降噪规则"
                      onClick={() => setRulesOpen(true)}
                      className="lantern-press grid h-7 w-7 place-items-center rounded-lg text-[var(--lantern-ink-muted)] hover:bg-[var(--lantern-surface-hover)] hover:text-[var(--lantern-ink-title)]"
                    >
                      <ListFilter className="lantern-icon-snap h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label="打开排版与样式片段"
                      onClick={() => setControlsOpen(true)}
                      className="lantern-press grid h-7 w-7 place-items-center rounded-lg text-[var(--lantern-ink-muted)] hover:bg-[var(--lantern-surface-hover)] hover:text-[var(--lantern-ink-title)]"
                    >
                      <Settings2 className="lantern-icon-snap h-4 w-4" />
                    </button>
                  </div>
                </div>
              </aside>
            </ResizablePanel>

            <ResizableHandle className="hidden bg-[var(--lantern-hairline)] md:flex" />
              </>
            ) : null}

            {/* CENTER: Home Sky Overview OR Balanced 56% Centered Editorial Reader */}
            <ResizablePanel
              defaultSize={
                isHomeView
                  ? sidebarCollapsed
                    ? "100%"
                    : "82%"
                  : `${56 + (sidebarCollapsed ? 18 : 0) + (timelineCollapsed ? 26 : 0)}%`
              }
              minSize="38%"
            >
              {isHomeView ? (
                <HomeSkyView
                  articles={activeNonArchivedArticles}
                  feeds={workspace.feeds}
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
                      className="mb-5 flex items-center justify-between gap-3 text-[12px] tabular-nums text-[var(--lantern-ink-muted)]"
                    >
                      <button
                        type="button"
                        aria-label="返回首页"
                        onClick={() =>
                          runViewTransition(() => {
                            workspace.setSelectedFeedId(null);
                            workspace.setView("home");
                          })
                        }
                        className="lantern-press inline-flex items-center gap-1 text-[var(--lantern-ink-muted)] hover:text-[var(--lantern-ink-title)]"
                      >
                        <ArrowLeft className="lantern-icon-snap h-3.5 w-3.5" />
                        <span>返回首页</span>
                      </button>
                      <span>
                        {workspace.visibleArticles.findIndex(
                          (a) => a.id === workspace.activeArticle?.id
                        ) + 1}{" "}
                        / {workspace.visibleArticles.length}
                      </span>
                    </div>

                    {(() => {
                      const channelName =
                        activeChannel?.title ?? workspace.activeArticle.author ?? "Lantern";
                      const distinctAuthor =
                        workspace.activeArticle.author &&
                        workspace.activeArticle.author.trim() !== channelName.trim()
                          ? workspace.activeArticle.author.trim()
                          : null;
                      return (
                        <>
                          <div className="mb-3">
                            <button
                              type="button"
                              data-lantern-channel-chip="true"
                              onClick={() =>
                                runViewTransition(() => {
                                  workspace.setSelectedFeedId(workspace.activeArticle!.feedId);
                                  workspace.setView("all");
                                })
                              }
                              className="lantern-press inline-flex items-center gap-2 text-[13px] font-semibold tracking-tight text-[var(--lantern-ink-title)] hover:opacity-75"
                            >
                              <FeedLogo
                                title={channelName}
                                siteUrl={activeChannel?.siteUrl}
                                rawUrl={activeChannel?.rawUrl}
                                size="md"
                              />
                              <span>{channelName}</span>
                            </button>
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
                            className="mb-7 border-b-[0.5px] border-[var(--lantern-hairline)] pb-5 text-[12.5px] tabular-nums text-[var(--lantern-ink-muted)]"
                          >
                            {distinctAuthor ? `${distinctAuthor} · ` : ""}
                            {formatPublishedDate(workspace.activeArticle.publishedAt)} ·{" "}
                            {formatRelativeAge(workspace.activeArticle.publishedAt)}
                          </p>
                        </>
                      );
                    })()}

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

                {/* Floating Minimal Frosted Reader Dock + Overflow Menu */}
                <div className="fixed bottom-6 left-1/2 z-30 flex -translate-x-1/2 flex-col items-center gap-2">
                  {dockMenuOpen && workspace.activeArticle ? (
                    <div
                      data-lantern-dock-menu="true"
                      className="lantern-glide-in lantern-glass-surface w-52 space-y-0.5 rounded-2xl border-[0.5px] border-[var(--lantern-hairline-strong)] p-1.5 text-[12.5px] shadow-[var(--lantern-shadow-float)]"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          const targetUrl = workspace.activeArticle?.url;
                          if (targetUrl && typeof navigator !== "undefined") {
                            void navigator.clipboard?.writeText(targetUrl).catch(() => {});
                          }
                          setDockMenuOpen(false);
                          flashNotice("已复制文章链接");
                        }}
                        className="lantern-press flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-[var(--lantern-ink-title)] hover:bg-[var(--lantern-surface-hover)]"
                      >
                        <span>复制文章链接</span>
                        <Copy className="lantern-icon-snap h-3.5 w-3.5 text-[var(--lantern-ink-muted)]" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const targetFeedId = workspace.activeArticle?.feedId;
                          if (targetFeedId) {
                            runViewTransition(() => {
                              workspace.setSelectedFeedId(targetFeedId);
                              workspace.setView("all");
                            });
                          }
                          setDockMenuOpen(false);
                        }}
                        className="lantern-press flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-[var(--lantern-ink-title)] hover:bg-[var(--lantern-surface-hover)]"
                      >
                        <span>前往所属订阅源</span>
                        <ArrowUpRight className="lantern-icon-snap h-3.5 w-3.5 text-[var(--lantern-ink-muted)]" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!dockUnsubConfirm) {
                            setDockUnsubConfirm(true);
                            return;
                          }
                          const targetFeedId = workspace.activeArticle?.feedId;
                          if (targetFeedId) {
                            workspace.removeFeed(targetFeedId);
                            flashNotice("已取消订阅该源");
                          }
                          setDockUnsubConfirm(false);
                          setDockMenuOpen(false);
                        }}
                        className={`lantern-press flex w-full items-center justify-between rounded-xl px-3 py-2 text-left font-medium ${
                          dockUnsubConfirm
                            ? "bg-[var(--primary)] text-[var(--primary-foreground)]"
                            : "text-[var(--lantern-ink-title)] hover:bg-[var(--lantern-surface-hover)]"
                        }`}
                      >
                        <span>{dockUnsubConfirm ? "确认退订该源" : "取消订阅该源"}</span>
                        <UserMinus className="lantern-icon-snap h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : null}

                  <div
                    data-lantern-region="toolbar"
                    className="lantern-dock-in lantern-glass-surface inline-flex items-center gap-0.5 rounded-full border border-[var(--lantern-hairline-strong)] px-2 py-1.5 shadow-[var(--lantern-shadow-float)]"
                  >
                    {workspace.activeArticle ? (
                      <>
                        <button
                          type="button"
                          aria-label="切换已读状态"
                          onClick={() => {
                            const article = workspace.activeArticle!;
                            if (!article.isRead) {
                              setSealHaloPulse((prev) => ({ ...prev, read: prev.read + 1 }));
                            }
                            workspace.toggleRead(article.id);
                          }}
                          className={`lantern-press relative inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[12.5px] font-medium hover:bg-[var(--lantern-surface-hover)] ${
                            workspace.activeArticle.isRead
                              ? "text-[var(--lantern-ink-title)]"
                              : "text-[var(--lantern-ink-muted)] hover:text-[var(--lantern-ink-title)]"
                          }`}
                        >
                          {sealHaloPulse.read > 0 && workspace.activeArticle.isRead ? (
                            <span
                              key={`read-halo-${sealHaloPulse.read}`}
                              aria-hidden="true"
                              className="lantern-seal-halo"
                            />
                          ) : null}
                          <Check
                            key={workspace.activeArticle.isRead ? "read" : "unread"}
                            className={`lantern-icon-snap h-3.5 w-3.5 shrink-0 ${
                              workspace.activeArticle.isRead ? "lantern-pop text-[var(--lantern-ink-title)]" : ""
                            }`}
                          />
                          {workspace.activeArticle.isRead ? "未读" : "已读"}
                        </button>
                        <button
                          type="button"
                          aria-label="切换朱印收藏"
                          aria-pressed={workspace.activeArticle.isStarred}
                          onClick={() => {
                            const article = workspace.activeArticle!;
                            if (!article.isStarred) {
                              setSealHaloPulse((prev) => ({ ...prev, star: prev.star + 1 }));
                            }
                            workspace.toggleStar(article.id);
                          }}
                          className={`lantern-press relative inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[12.5px] font-medium hover:bg-[var(--lantern-surface-hover)] ${
                            workspace.activeArticle.isStarred
                              ? "text-[var(--lantern-seal)]"
                              : "text-[var(--lantern-ink-muted)] hover:text-[var(--lantern-ink-title)]"
                          }`}
                        >
                          {sealHaloPulse.star > 0 && workspace.activeArticle.isStarred ? (
                            <span
                              key={`star-halo-${sealHaloPulse.star}`}
                              aria-hidden="true"
                              className="lantern-seal-halo"
                            />
                          ) : null}
                          <Star
                            key={workspace.activeArticle.isStarred ? "starred" : "unstarred"}
                            className={`lantern-icon-snap h-3.5 w-3.5 shrink-0 ${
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
                            <ArchiveRestore className="lantern-icon-snap h-3.5 w-3.5 shrink-0" />
                          ) : (
                            <Archive className="lantern-icon-snap h-3.5 w-3.5 shrink-0" />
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
                        <ExternalLink className="lantern-icon-snap h-3.5 w-3.5" />
                      </a>
                    ) : null}

                    {workspace.activeArticle ? (
                      <button
                        type="button"
                        aria-label="更多阅读操作"
                        aria-expanded={dockMenuOpen}
                        onClick={() => {
                          setDockMenuOpen((prev) => !prev);
                          setDockUnsubConfirm(false);
                        }}
                        className="lantern-press inline-flex h-8 items-center rounded-full px-2.5 text-[var(--lantern-ink-muted)] hover:bg-[var(--lantern-surface-hover)] hover:text-[var(--lantern-ink-title)]"
                      >
                        <MoreHorizontal className="lantern-icon-snap h-3.5 w-3.5" />
                      </button>
                    ) : null}
                  </div>
                </div>
              </section>
              )}
            </ResizablePanel>

            {!isHomeView && !timelineCollapsed ? (
              <>
            <ResizableHandle className="hidden bg-[var(--lantern-hairline)] md:flex" />

            {/* RIGHT: Borderless Hairline Article Queue (26%) */}
            <ResizablePanel
              defaultSize="26%"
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
                    <button
                      type="button"
                      aria-label="收起右侧队列"
                      title="收起右侧队列 (])"
                      onClick={() => setTimelineCollapsed(true)}
                      className="lantern-press hidden h-7 w-7 place-items-center rounded-lg text-[var(--lantern-ink-muted)] hover:bg-[var(--lantern-surface-hover)] hover:text-[var(--lantern-ink-title)] md:grid"
                    >
                      <PanelRightClose className="lantern-icon-snap h-3.5 w-3.5" />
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
                      const itemFeed = workspace.feeds.find((f) => f.id === item.feedId);
                      const sourceLabel = itemFeed?.title ?? item.author ?? "Lantern";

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
                                  className={`inline-flex min-w-0 items-center gap-1.5 font-medium ${
                                    item.isStarred
                                      ? "text-[var(--lantern-ink-title)]"
                                      : "text-[var(--lantern-ink-muted)]"
                                  }`}
                                >
                                  <FeedLogo
                                    title={sourceLabel}
                                    siteUrl={itemFeed?.siteUrl}
                                    rawUrl={itemFeed?.rawUrl}
                                    size="sm"
                                  />
                                  <span className="truncate">{item.author ?? sourceLabel}</span>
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
                            className={`lantern-row-interactive relative grid w-full gap-3 rounded-[10px] py-4 pr-8 pl-5 text-left outline-none focus-visible:ring-2 focus-visible:ring-[var(--lantern-ink-title)] ${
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
                                  className={`inline-flex min-w-0 items-center gap-1.5 font-medium ${
                                    item.isStarred
                                      ? "text-[var(--lantern-ink-title)]"
                                      : "text-[var(--lantern-ink-muted)]"
                                  }`}
                                >
                                  <FeedLogo
                                    title={sourceLabel}
                                    siteUrl={itemFeed?.siteUrl}
                                    rawUrl={itemFeed?.rawUrl}
                                    size="sm"
                                  />
                                  <span className="truncate">{item.author ?? sourceLabel}</span>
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
        onOpenRules={() => setRulesOpen(true)}
        onOpenImport={() => setAddFeedOpen(true)}
        onRefreshAll={() => void workspace.refreshAllFeeds()}
        onExportOpml={handleExportOpml}
        onToggleManage={() => setManageMode((prev) => !prev)}
        onChangeColorScheme={workspace.setColorScheme}
        onChangePreset={workspace.setPreset}
      />

      <ActionRulesDialog
        open={rulesOpen}
        onOpenChange={setRulesOpen}
        rules={workspace.actionRules}
        feeds={workspace.feeds}
        groups={workspace.groups}
        onSaveRule={workspace.saveActionRule}
        onToggleRule={workspace.toggleActionRule}
        onDeleteRule={workspace.deleteActionRule}
        onPreviewRule={workspace.previewActionRuleMatches}
        onApplyRetroactively={workspace.applyActionRuleRetroactively}
      />

      {statusToast ? (
        <div
          role="status"
          data-lantern-toast="true"
          className="fixed top-4 right-5 z-50 rounded-full bg-[var(--primary)] px-3.5 py-1.5 text-[12px] font-medium text-[var(--primary-foreground)] shadow-[var(--lantern-shadow-float)]"
        >
          {statusToast}
        </div>
      ) : null}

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
              上传 Feedly / Folo 导出的 `.opml` 文件，或粘贴 OPML XML 与订阅地址。
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddFeedSubmit} className="space-y-3">
            <div className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-[var(--lantern-hairline-strong)] bg-[var(--lantern-surface-soft)] px-3 py-2.5">
              <span className="text-[12px] text-[var(--lantern-ink-muted)]">
                支持 `.opml` / `.xml` 订阅导出文件
              </span>
              <input
                ref={opmlFileInputRef}
                type="file"
                accept=".opml,.xml,text/xml,application/xml"
                aria-label="上传 OPML 文件"
                onChange={(e) => void handleOpmlFileUpload(e)}
                className="sr-only"
              />
              <button
                type="button"
                onClick={() => opmlFileInputRef.current?.click()}
                className="lantern-press inline-flex shrink-0 items-center gap-1.5 rounded-full border-[0.5px] border-[var(--lantern-hairline-strong)] bg-[var(--lantern-canvas)] px-3 py-1 text-[12px] font-medium text-[var(--lantern-ink-title)] hover:bg-[var(--lantern-surface-hover)]"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>选择 .opml 文件</span>
              </button>
            </div>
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
  initialGroups,
  initialFeeds,
  initialArticles,
  initialSnippets,
  search
}: {
  ports: LanternPorts;
  initialGroups?: readonly Group[];
  initialFeeds?: readonly Feed[];
  initialArticles?: readonly Article[];
  initialSnippets?: readonly ThemeSnippet[];
  search?: string;
}) {
  return (
    <LanternProvider ports={ports}>
      <LanternShell
        initialGroups={initialGroups}
        initialFeeds={initialFeeds}
        initialArticles={initialArticles}
        initialSnippets={initialSnippets}
        search={search}
      />
    </LanternProvider>
  );
}
