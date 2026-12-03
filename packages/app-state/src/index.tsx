import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import type {
  Article,
  Feed,
  FeedFetcher,
  StorageAdapter,
  SyncAdapter,
  ThemeSnippet
} from "@lantern/protocol";
import { resolveFeedUrl } from "@lantern/feed-engine";
import {
  CURATED_STARTER_PACKS,
  parseSubscriptionsInput,
  type StarterPack
} from "./starter-packs.js";

export { CURATED_STARTER_PACKS, parseSubscriptionsInput, type StarterPack };

export type SmartView = "home" | "unread" | "today" | "starred" | "all";
export type ReaderBodyFont = "sans" | "serif" | "wenkai";
export type TimelineLayout = "list" | "card";
export type HomeLayout = "editorial" | "card" | "list";

export interface LanternPorts {
  storage: StorageAdapter;
  fetcher: FeedFetcher;
  sync: SyncAdapter;
}

const LanternPortsContext = createContext<LanternPorts | null>(null);

export function LanternProvider({
  ports,
  children
}: {
  ports: LanternPorts;
  children: ReactNode;
}) {
  return (
    <LanternPortsContext.Provider value={ports}>
      {children}
    </LanternPortsContext.Provider>
  );
}

export function useLanternPorts(): LanternPorts {
  const ctx = useContext(LanternPortsContext);
  if (!ctx) {
    throw new Error("useLanternPorts must be used inside <LanternProvider>");
  }
  return ctx;
}

export function filterArticlesByView(
  articles: readonly Article[],
  view: SmartView,
  feedId: string | null = null
): Article[] {
  const scoped = feedId ? articles.filter((a) => a.feedId === feedId) : articles;
  if (view === "unread") return scoped.filter((a) => !a.isRead);
  if (view === "starred") return scoped.filter((a) => a.isStarred);
  return [...scoped];
}

export function stepSelectedArticleId(
  articles: readonly Article[],
  currentId: string | null,
  delta: 1 | -1
): string | null {
  if (articles.length === 0) return null;
  const idx = currentId ? articles.findIndex((a) => a.id === currentId) : -1;
  if (idx === -1) return articles[0]?.id ?? null;
  const nextIdx = Math.max(0, Math.min(articles.length - 1, idx + delta));
  return articles[nextIdx]?.id ?? null;
}

export function getResolvedPreviewUrl(feed: Pick<Feed, "rawUrl">, instance?: string): string {
  return resolveFeedUrl(feed.rawUrl, instance);
}

export function clampFontScale(scale: number): number {
  return Math.round(Math.max(0.85, Math.min(1.3, scale)) * 100) / 100;
}

export function useReadingSelection(initialArticles: readonly Article[]) {
  const [view, setView] = useState<SmartView>("unread");
  const [selectedId, setSelectedId] = useState<string | null>(
    initialArticles[0]?.id ?? null
  );
  const [snippets, setSnippets] = useState<ThemeSnippet[]>([]);

  const visibleArticles = useMemo(
    () => filterArticlesByView(initialArticles, view),
    [initialArticles, view]
  );

  const activeArticle = useMemo(
    () =>
      visibleArticles.find((a) => a.id === selectedId) ??
      visibleArticles[0] ??
      null,
    [visibleArticles, selectedId]
  );

  return {
    view,
    setView,
    visibleArticles,
    activeArticle,
    selectArticle: setSelectedId,
    snippets,
    setSnippets
  };
}

export interface LanternWorkspaceInitial {
  feeds?: readonly Feed[];
  articles?: readonly Article[];
  snippets?: readonly ThemeSnippet[];
  initialView?: SmartView;
}

export function useLanternWorkspace(initial: LanternWorkspaceInitial = {}) {
  const [feeds, setFeeds] = useState<Feed[]>(() => [...(initial.feeds ?? [])]);
  const [articles, setArticles] = useState<Article[]>(() => [...(initial.articles ?? [])]);
  const [view, setView] = useState<SmartView>(initial.initialView ?? "unread");
  const [selectedFeedId, setSelectedFeedId] = useState<string | null>(null);
  const [selectedArticleId, setSelectedArticleId] = useState<string | null>(
    initial.articles?.[0]?.id ?? null
  );
  const [hideUnreadBadges, setHideUnreadBadges] = useState<boolean>(false);
  const [timelineLayout, setTimelineLayout] = useState<TimelineLayout>("list");
  const [homeLayout, setHomeLayout] = useState<HomeLayout>("editorial");
  const [showCovers, setShowCovers] = useState<boolean>(false);
  const [bodyFont, setBodyFont] = useState<ReaderBodyFont>("sans");
  const [fontScale, setFontScaleRaw] = useState<number>(1);
  const [snippets, setSnippets] = useState<ThemeSnippet[]>(() => [
    ...(initial.snippets ?? [])
  ]);

  const setFontScale = useCallback((next: number) => {
    setFontScaleRaw(clampFontScale(next));
  }, []);

  const visibleArticles = useMemo(
    () => filterArticlesByView(articles, view, selectedFeedId),
    [articles, view, selectedFeedId]
  );

  const activeArticle = useMemo(
    () =>
      visibleArticles.find((a) => a.id === selectedArticleId) ??
      visibleArticles[0] ??
      null,
    [visibleArticles, selectedArticleId]
  );

  const unreadCount = useMemo(
    () => articles.filter((a) => !a.isRead).length,
    [articles]
  );

  const starredCount = useMemo(
    () => articles.filter((a) => a.isStarred).length,
    [articles]
  );

  const toggleRead = useCallback((articleId: string) => {
    setArticles((prev) =>
      prev.map((a) => (a.id === articleId ? { ...a, isRead: !a.isRead } : a))
    );
  }, []);

  const toggleStar = useCallback((articleId: string) => {
    setArticles((prev) =>
      prev.map((a) => (a.id === articleId ? { ...a, isStarred: !a.isStarred } : a))
    );
  }, []);

  const stepArticle = useCallback(
    (delta: 1 | -1) => {
      const next = stepSelectedArticleId(
        visibleArticles,
        activeArticle?.id ?? selectedArticleId,
        delta
      );
      if (next) setSelectedArticleId(next);
    },
    [visibleArticles, activeArticle, selectedArticleId]
  );

  const openArticleFromHome = useCallback(
    (articleId: string) => {
      const target = articles.find((a) => a.id === articleId);
      setSelectedFeedId(null);
      setSelectedArticleId(articleId);
      setView(target && target.isRead ? "all" : "unread");
    },
    [articles]
  );

  const applyStarterPack = useCallback((packId: string) => {
    const pack = CURATED_STARTER_PACKS.find((p) => p.id === packId);
    if (!pack) return false;
    setFeeds((prev) => {
      const existing = new Set(prev.map((f) => f.id));
      return [...prev, ...pack.feeds.filter((f) => !existing.has(f.id))];
    });
    setArticles((prev) => {
      const existing = new Set(prev.map((a) => a.id));
      const merged = [...pack.articles.filter((a) => !existing.has(a.id)), ...prev];
      return merged;
    });
    setView("unread");
    setSelectedFeedId(null);
    setSelectedArticleId(pack.articles[0]?.id ?? null);
    return true;
  }, []);

  const importSubscriptions = useCallback((rawInput: string) => {
    const parsed = parseSubscriptionsInput(rawInput);
    if (parsed.feeds.length === 0) return 0;
    setFeeds((prev) => [...prev, ...parsed.feeds]);
    setArticles((prev) => [...parsed.articles, ...prev]);
    setView("unread");
    setSelectedFeedId(null);
    setSelectedArticleId(parsed.articles[0]?.id ?? null);
    return parsed.feeds.length;
  }, []);

  const addSnippet = useCallback((name: string, css: string) => {
    const id = `snippet-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const next: ThemeSnippet = {
      id,
      name: name.trim() || "自定义片段",
      css,
      enabled: true
    };
    setSnippets((prev) => [...prev, next]);
    return next;
  }, []);

  const toggleSnippet = useCallback((id: string) => {
    setSnippets((prev) =>
      prev.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s))
    );
  }, []);

  const updateSnippetCss = useCallback((id: string, css: string) => {
    setSnippets((prev) => prev.map((s) => (s.id === id ? { ...s, css } : s)));
  }, []);

  const removeSnippet = useCallback((id: string) => {
    setSnippets((prev) => prev.filter((s) => s.id !== id));
  }, []);

  return {
    feeds,
    articles,
    view,
    setView,
    selectedFeedId,
    setSelectedFeedId,
    visibleArticles,
    activeArticle,
    selectArticle: setSelectedArticleId,
    unreadCount,
    starredCount,
    hideUnreadBadges,
    setHideUnreadBadges,
    timelineLayout,
    setTimelineLayout,
    homeLayout,
    setHomeLayout,
    showCovers,
    setShowCovers,
    openArticleFromHome,
    bodyFont,
    setBodyFont,
    fontScale,
    setFontScale,
    snippets,
    setSnippets,
    addSnippet,
    toggleSnippet,
    updateSnippetCss,
    removeSnippet,
    toggleRead,
    toggleStar,
    stepArticle,
    applyStarterPack,
    importSubscriptions
  };
}
