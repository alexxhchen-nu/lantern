import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode
} from "react";
import type {
  ActionRule,
  AppearancePreferences,
  Article,
  ColorSchemePreference,
  Feed,
  FeedFetcher,
  FeedSyncStatus,
  Group,
  ReaderBodyFont,
  ResolvedColorScheme,
  RuleActionType,
  RuleCondition,
  RuleField,
  RuleMatchMode,
  RuleOperator,
  StorageAdapter,
  SyncAdapter,
  ThemePreset,
  ThemeSnippet,
  TimelineLayout
} from "@lantern/protocol";
import {
  DEFAULT_RSSHUB_INSTANCE,
  matchesActionRule,
  previewActionRule,
  resolveFeedUrl,
  serializeOpml,
  validateRuleCondition,
  type ActionRulePreview
} from "@lantern/feed-engine";
import {
  CURATED_STARTER_PACKS,
  parseSubscriptionsInput,
  type StarterPack
} from "./starter-packs.js";
import { MAX_REFRESH_CONCURRENCY, refreshSingleFeed, runWithConcurrency } from "./sync.js";

export {
  CURATED_STARTER_PACKS,
  DEFAULT_RSSHUB_INSTANCE,
  parseSubscriptionsInput,
  previewActionRule,
  resolveFeedUrl,
  serializeOpml,
  validateRuleCondition,
  type ActionRule,
  type ActionRulePreview,
  type AppearancePreferences,
  type ColorSchemePreference,
  type Group,
  type ReaderBodyFont,
  type ResolvedColorScheme,
  type RuleActionType,
  type RuleCondition,
  type RuleField,
  type RuleMatchMode,
  type RuleOperator,
  type StarterPack,
  type ThemePreset,
  type TimelineLayout
};

export type SmartView = "home" | "unread" | "today" | "starred" | "all";
export type HomeLayout = "editorial" | "card" | "list";

export const DEFAULT_APPEARANCE_PREFERENCES: Readonly<AppearancePreferences> = {
  preset: "museum",
  colorScheme: "light",
  glassBlur: 24,
  glassOpacity: 0.8,
  readingMeasure: 39,
  bodyFont: "sans",
  fontScale: 1,
  hideUnreadBadges: false,
  showCovers: false,
  timelineLayout: "list"
};

const VALID_THEME_PRESETS = new Set<ThemePreset>([
  "museum",
  "cotton",
  "ivory",
  "celadon",
  "bamboo"
]);
const VALID_COLOR_SCHEMES = new Set<ColorSchemePreference>(["light", "dark", "system"]);
const VALID_BODY_FONTS = new Set<ReaderBodyFont>(["sans", "serif", "wenkai"]);
const VALID_TIMELINE_LAYOUTS = new Set<TimelineLayout>(["list", "card"]);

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
  if (view === "starred") return scoped.filter((a) => a.isStarred);
  const active = scoped.filter((a) => !a.isArchived);
  if (view === "unread") return active.filter((a) => !a.isRead);
  return [...active];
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
  if (!Number.isFinite(scale)) return DEFAULT_APPEARANCE_PREFERENCES.fontScale;
  return Math.round(Math.max(0.85, Math.min(1.3, scale)) * 100) / 100;
}

export function clampGlassBlur(blurPx: number): number {
  if (!Number.isFinite(blurPx)) return DEFAULT_APPEARANCE_PREFERENCES.glassBlur;
  return Math.round(Math.max(0, Math.min(32, blurPx)));
}

export function clampGlassOpacity(opacity: number): number {
  if (!Number.isFinite(opacity)) return DEFAULT_APPEARANCE_PREFERENCES.glassOpacity;
  return Math.round(Math.max(0.55, Math.min(1, opacity)) * 100) / 100;
}

export function clampReadingMeasure(rem: number): number {
  if (!Number.isFinite(rem)) return DEFAULT_APPEARANCE_PREFERENCES.readingMeasure;
  return Math.round(Math.max(34, Math.min(46, rem)));
}

export function sanitizeAppearancePreferences(
  input?: Partial<AppearancePreferences> | null
): AppearancePreferences {
  if (!input || typeof input !== "object") {
    return { ...DEFAULT_APPEARANCE_PREFERENCES };
  }
  return {
    preset: VALID_THEME_PRESETS.has(input.preset as ThemePreset)
      ? (input.preset as ThemePreset)
      : DEFAULT_APPEARANCE_PREFERENCES.preset,
    colorScheme: VALID_COLOR_SCHEMES.has(input.colorScheme as ColorSchemePreference)
      ? (input.colorScheme as ColorSchemePreference)
      : DEFAULT_APPEARANCE_PREFERENCES.colorScheme,
    glassBlur:
      typeof input.glassBlur === "number"
        ? clampGlassBlur(input.glassBlur)
        : DEFAULT_APPEARANCE_PREFERENCES.glassBlur,
    glassOpacity:
      typeof input.glassOpacity === "number"
        ? clampGlassOpacity(input.glassOpacity)
        : DEFAULT_APPEARANCE_PREFERENCES.glassOpacity,
    readingMeasure:
      typeof input.readingMeasure === "number"
        ? clampReadingMeasure(input.readingMeasure)
        : DEFAULT_APPEARANCE_PREFERENCES.readingMeasure,
    bodyFont: VALID_BODY_FONTS.has(input.bodyFont as ReaderBodyFont)
      ? (input.bodyFont as ReaderBodyFont)
      : DEFAULT_APPEARANCE_PREFERENCES.bodyFont,
    fontScale:
      typeof input.fontScale === "number"
        ? clampFontScale(input.fontScale)
        : DEFAULT_APPEARANCE_PREFERENCES.fontScale,
    hideUnreadBadges:
      typeof input.hideUnreadBadges === "boolean"
        ? input.hideUnreadBadges
        : DEFAULT_APPEARANCE_PREFERENCES.hideUnreadBadges,
    showCovers:
      typeof input.showCovers === "boolean"
        ? input.showCovers
        : DEFAULT_APPEARANCE_PREFERENCES.showCovers,
    timelineLayout: VALID_TIMELINE_LAYOUTS.has(input.timelineLayout as TimelineLayout)
      ? (input.timelineLayout as TimelineLayout)
      : DEFAULT_APPEARANCE_PREFERENCES.timelineLayout
  };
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
  groups?: readonly Group[];
  feeds?: readonly Feed[];
  articles?: readonly Article[];
  snippets?: readonly ThemeSnippet[];
  actionRules?: readonly ActionRule[];
  initialView?: SmartView;
  initialAppearance?: Partial<AppearancePreferences>;
  ports?: LanternPorts;
  rsshubInstance?: string;
}

export interface SaveActionRuleInput {
  id?: string;
  name: string;
  enabled?: boolean;
  matchMode: RuleMatchMode;
  conditions: RuleCondition[];
  actions: RuleActionType[];
  feedIds?: string[];
  groupIds?: string[];
}

const STARTER_GROUP_LABELS: Record<string, string> = {
  design: "设计工艺",
  engineering: "工程技术",
  culture: "文化随笔",
  ai: "人工智能",
  imported: "已导入"
};

function ensureMissingGroups(
  existingGroups: readonly Group[],
  feeds: readonly Feed[],
  nameHints?: ReadonlyMap<string, string>
): Group[] {
  const seen = new Set(existingGroups.map((g) => g.id));
  const created: Group[] = [];
  let nextOrder = existingGroups.reduce((max, g) => Math.max(max, g.sortOrder), 0);

  for (const feed of feeds) {
    if (!feed.groupId || seen.has(feed.groupId)) continue;
    seen.add(feed.groupId);
    nextOrder += 1;
    created.push({
      id: feed.groupId,
      name: nameHints?.get(feed.groupId) ?? STARTER_GROUP_LABELS[feed.groupId] ?? feed.groupId,
      parentId: null,
      sortOrder: nextOrder
    });
  }
  return created;
}

function mergeFeedArticles(
  existing: readonly Article[],
  feedId: string,
  incoming: readonly Article[]
): Article[] {
  const others = existing.filter((a) => a.feedId !== feedId);
  return [...incoming, ...others].sort((a, b) => b.publishedAt - a.publishedAt);
}

export function useLanternWorkspace(initial: LanternWorkspaceInitial = {}) {
  const contextPorts = useContext(LanternPortsContext);
  const resolvedPorts = initial.ports ?? contextPorts ?? undefined;
  const hasInitialSeed =
    (initial.groups?.length ?? 0) > 0 ||
    (initial.feeds?.length ?? 0) > 0 ||
    (initial.articles?.length ?? 0) > 0 ||
    (initial.snippets?.length ?? 0) > 0 ||
    (initial.actionRules?.length ?? 0) > 0;

  const [groups, setGroups] = useState<Group[]>(() => [...(initial.groups ?? [])]);
  const [feeds, setFeeds] = useState<Feed[]>(() => [...(initial.feeds ?? [])]);
  const [articles, setArticles] = useState<Article[]>(() => [...(initial.articles ?? [])]);
  const [view, setView] = useState<SmartView>(initial.initialView ?? "unread");
  const [selectedFeedId, setSelectedFeedId] = useState<string | null>(null);
  const [selectedArticleId, setSelectedArticleId] = useState<string | null>(
    initial.articles?.[0]?.id ?? null
  );
  const [initialAppearance] = useState<AppearancePreferences>(() =>
    sanitizeAppearancePreferences(initial.initialAppearance)
  );
  const [preset, setPreset] = useState<ThemePreset>(initialAppearance.preset);
  const [colorScheme, setColorScheme] = useState<ColorSchemePreference>(
    initialAppearance.colorScheme
  );
  const [glassBlur, setGlassBlurRaw] = useState<number>(initialAppearance.glassBlur);
  const [glassOpacity, setGlassOpacityRaw] = useState<number>(initialAppearance.glassOpacity);
  const [readingMeasure, setReadingMeasureRaw] = useState<number>(initialAppearance.readingMeasure);
  const [hideUnreadBadges, setHideUnreadBadges] = useState<boolean>(
    initialAppearance.hideUnreadBadges
  );
  const [timelineLayout, setTimelineLayout] = useState<TimelineLayout>(
    initialAppearance.timelineLayout
  );
  const [homeLayout, setHomeLayout] = useState<HomeLayout>("editorial");
  const [showCovers, setShowCovers] = useState<boolean>(initialAppearance.showCovers);
  const [bodyFont, setBodyFont] = useState<ReaderBodyFont>(initialAppearance.bodyFont);
  const [fontScale, setFontScaleRaw] = useState<number>(initialAppearance.fontScale);
  const [snippets, setSnippets] = useState<ThemeSnippet[]>(() => [
    ...(initial.snippets ?? [])
  ]);
  const [actionRules, setActionRules] = useState<ActionRule[]>(() => [
    ...(initial.actionRules ?? [])
  ]);
  const [isHydrated, setIsHydrated] = useState<boolean>(
    () => !resolvedPorts || hasInitialSeed
  );
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [feedSyncStatus, setFeedSyncStatus] = useState<Record<string, FeedSyncStatus>>({});

  const groupsRef = useRef(groups);
  groupsRef.current = groups;
  const feedsRef = useRef(feeds);
  feedsRef.current = feeds;
  const articlesRef = useRef(articles);
  articlesRef.current = articles;
  const snippetsRef = useRef(snippets);
  snippetsRef.current = snippets;
  const actionRulesRef = useRef(actionRules);
  actionRulesRef.current = actionRules;
  const rsshubRef = useRef(initial.rsshubInstance ?? DEFAULT_RSSHUB_INSTANCE);
  rsshubRef.current = initial.rsshubInstance ?? DEFAULT_RSSHUB_INSTANCE;

  useEffect(() => {
    if (!resolvedPorts) {
      setIsHydrated(true);
      return;
    }

    let cancelled = false;
    void (async () => {
      try {
        const [storedGroups, storedFeeds, storedArticles, storedSnippets, storedRules] =
          await Promise.all([
            resolvedPorts.storage.listGroups(),
            resolvedPorts.storage.listFeeds(),
            resolvedPorts.storage.listArticles(),
            resolvedPorts.storage.listSnippets(),
            resolvedPorts.storage.listActionRules()
          ]);
        if (cancelled) return;
        if (
          storedGroups.length > 0 ||
          storedFeeds.length > 0 ||
          storedArticles.length > 0 ||
          storedSnippets.length > 0 ||
          storedRules.length > 0
        ) {
          setGroups(storedGroups);
          setFeeds(storedFeeds);
          setArticles(storedArticles);
          setSnippets(storedSnippets);
          setActionRules(storedRules);
          setSelectedArticleId((prev) => prev ?? storedArticles[0]?.id ?? null);
        }
      } catch {
        // Keep in-memory state if storage read fails
      } finally {
        if (!cancelled) {
          setIsHydrated(true);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [resolvedPorts]);

  const setFontScale = useCallback((next: number) => {
    setFontScaleRaw(clampFontScale(next));
  }, []);

  const setGlassBlur = useCallback((next: number) => {
    setGlassBlurRaw(clampGlassBlur(next));
  }, []);

  const setGlassOpacity = useCallback((next: number) => {
    setGlassOpacityRaw(clampGlassOpacity(next));
  }, []);

  const setReadingMeasure = useCallback((next: number) => {
    setReadingMeasureRaw(clampReadingMeasure(next));
  }, []);

  const appearance = useMemo<AppearancePreferences>(
    () => ({
      preset,
      colorScheme,
      glassBlur,
      glassOpacity,
      readingMeasure,
      bodyFont,
      fontScale,
      hideUnreadBadges,
      showCovers,
      timelineLayout
    }),
    [
      preset,
      colorScheme,
      glassBlur,
      glassOpacity,
      readingMeasure,
      bodyFont,
      fontScale,
      hideUnreadBadges,
      showCovers,
      timelineLayout
    ]
  );

  const resetAppearance = useCallback(() => {
    setPreset(DEFAULT_APPEARANCE_PREFERENCES.preset);
    setColorScheme(DEFAULT_APPEARANCE_PREFERENCES.colorScheme);
    setGlassBlurRaw(DEFAULT_APPEARANCE_PREFERENCES.glassBlur);
    setGlassOpacityRaw(DEFAULT_APPEARANCE_PREFERENCES.glassOpacity);
    setReadingMeasureRaw(DEFAULT_APPEARANCE_PREFERENCES.readingMeasure);
    setBodyFont(DEFAULT_APPEARANCE_PREFERENCES.bodyFont);
    setFontScaleRaw(DEFAULT_APPEARANCE_PREFERENCES.fontScale);
    setHideUnreadBadges(DEFAULT_APPEARANCE_PREFERENCES.hideUnreadBadges);
    setShowCovers(DEFAULT_APPEARANCE_PREFERENCES.showCovers);
    setTimelineLayout(DEFAULT_APPEARANCE_PREFERENCES.timelineLayout);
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
    () => articles.filter((a) => !a.isRead && !a.isArchived).length,
    [articles]
  );

  const starredCount = useMemo(
    () => articles.filter((a) => a.isStarred).length,
    [articles]
  );

  const toggleRead = useCallback(
    (articleId: string) => {
      const target = articlesRef.current.find((a) => a.id === articleId);
      if (!target) return;
      const nextRead = !target.isRead;
      setArticles((prev) =>
        prev.map((a) => (a.id === articleId ? { ...a, isRead: nextRead } : a))
      );
      void resolvedPorts?.storage.markArticleRead(articleId, nextRead).catch(() => {});
    },
    [resolvedPorts]
  );

  const toggleStar = useCallback(
    (articleId: string) => {
      const target = articlesRef.current.find((a) => a.id === articleId);
      if (!target) return;
      const nextStarred = !target.isStarred;
      setArticles((prev) =>
        prev.map((a) => (a.id === articleId ? { ...a, isStarred: nextStarred } : a))
      );
      void resolvedPorts?.storage.toggleArticleStar(articleId, nextStarred).catch(() => {});
    },
    [resolvedPorts]
  );

  const toggleArchive = useCallback(
    (articleId: string) => {
      const target = articlesRef.current.find((a) => a.id === articleId);
      if (!target) return;
      const nextArchived = !Boolean(target.isArchived);
      setArticles((prev) =>
        prev.map((a) => (a.id === articleId ? { ...a, isArchived: nextArchived } : a))
      );
      void resolvedPorts?.storage.toggleArticleArchive(articleId, nextArchived).catch(() => {});
    },
    [resolvedPorts]
  );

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

  const applyStarterPack = useCallback(
    (packId: string) => {
      const pack = CURATED_STARTER_PACKS.find((p) => p.id === packId);
      if (!pack) return false;
      const existingFeedIds = new Set(feedsRef.current.map((f) => f.id));
      const newFeeds = pack.feeds.filter((f) => !existingFeedIds.has(f.id));
      const existingArticleIds = new Set(articlesRef.current.map((a) => a.id));
      const newArticles = pack.articles.filter((a) => !existingArticleIds.has(a.id));

      const createdGroups = ensureMissingGroups(groupsRef.current, newFeeds);
      if (createdGroups.length > 0) {
        const nextGroups = [...groupsRef.current, ...createdGroups];
        groupsRef.current = nextGroups;
        setGroups(nextGroups);
      }
      const nextFeeds = [...feedsRef.current, ...newFeeds];
      feedsRef.current = nextFeeds;
      setFeeds(nextFeeds);
      const nextArticles = [...newArticles, ...articlesRef.current];
      articlesRef.current = nextArticles;
      setArticles(nextArticles);
      setView("unread");
      setSelectedFeedId(null);
      setSelectedArticleId(pack.articles[0]?.id ?? null);

      if (resolvedPorts) {
        for (const g of createdGroups) {
          void resolvedPorts.storage.upsertGroup(g).catch(() => {});
        }
        for (const f of newFeeds) {
          void resolvedPorts.storage.upsertFeed(f).catch(() => {});
        }
        if (newArticles.length > 0) {
          void resolvedPorts.storage.upsertArticles(newArticles).catch(() => {});
        }
      }
      return true;
    },
    [resolvedPorts]
  );

  const importSubscriptions = useCallback(
    (rawInput: string) => {
      const parsed = parseSubscriptionsInput(rawInput);
      if (parsed.feeds.length === 0) return 0;

      const existingUrls = new Set(feedsRef.current.map((f) => f.rawUrl.trim().toLowerCase()));
      const newFeeds = parsed.feeds.filter((f) => !existingUrls.has(f.rawUrl.trim().toLowerCase()));
      if (newFeeds.length === 0) return 0;

      const acceptedFeedIds = new Set(newFeeds.map((f) => f.id));
      const newArticles = parsed.articles.filter((a) => acceptedFeedIds.has(a.feedId));
      const createdGroups = ensureMissingGroups(groupsRef.current, newFeeds, parsed.groupNames);

      if (createdGroups.length > 0) {
        const nextGroups = [...groupsRef.current, ...createdGroups];
        groupsRef.current = nextGroups;
        setGroups(nextGroups);
      }
      const nextFeeds = [...feedsRef.current, ...newFeeds];
      feedsRef.current = nextFeeds;
      setFeeds(nextFeeds);
      const nextArticles = [...newArticles, ...articlesRef.current];
      articlesRef.current = nextArticles;
      setArticles(nextArticles);
      setView("unread");
      setSelectedFeedId(null);
      setSelectedArticleId(newArticles[0]?.id ?? null);

      if (resolvedPorts) {
        for (const g of createdGroups) {
          void resolvedPorts.storage.upsertGroup(g).catch(() => {});
        }
        for (const f of newFeeds) {
          void resolvedPorts.storage.upsertFeed(f).catch(() => {});
        }
        if (newArticles.length > 0) {
          void resolvedPorts.storage.upsertArticles(newArticles).catch(() => {});
        }
      }
      return newFeeds.length;
    },
    [resolvedPorts]
  );

  const createGroup = useCallback(
    (name: string): Group | null => {
      const trimmed = name.trim();
      if (!trimmed) return null;
      const maxOrder = groupsRef.current.reduce((max, g) => Math.max(max, g.sortOrder), 0);
      const slug =
        trimmed
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "") || "group";
      const next: Group = {
        id: `${slug}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
        name: trimmed,
        parentId: null,
        sortOrder: maxOrder + 1
      };
      const nextGroups = [...groupsRef.current, next];
      groupsRef.current = nextGroups;
      setGroups(nextGroups);
      void resolvedPorts?.storage.upsertGroup(next).catch(() => {});
      return next;
    },
    [resolvedPorts]
  );

  const renameGroup = useCallback(
    (groupId: string, name: string) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      const target = groupsRef.current.find((g) => g.id === groupId);
      if (!target) return;
      const updated: Group = { ...target, name: trimmed };
      const nextGroups = groupsRef.current.map((g) => (g.id === groupId ? updated : g));
      groupsRef.current = nextGroups;
      setGroups(nextGroups);
      void resolvedPorts?.storage.upsertGroup(updated).catch(() => {});
    },
    [resolvedPorts]
  );

  const deleteGroup = useCallback(
    (groupId: string) => {
      const nextGroups = groupsRef.current.filter((g) => g.id !== groupId);
      groupsRef.current = nextGroups;
      setGroups(nextGroups);
      const nextFeeds = feedsRef.current.map((f) =>
        f.groupId === groupId ? { ...f, groupId: null } : f
      );
      feedsRef.current = nextFeeds;
      setFeeds(nextFeeds);
      void resolvedPorts?.storage.deleteGroup(groupId).catch(() => {});
    },
    [resolvedPorts]
  );

  const assignFeedGroup = useCallback(
    (feedId: string, groupId: string | null) => {
      const target = feedsRef.current.find((f) => f.id === feedId);
      if (!target) return;
      const updated: Feed = { ...target, groupId: groupId || null };
      const nextFeeds = feedsRef.current.map((f) => (f.id === feedId ? updated : f));
      feedsRef.current = nextFeeds;
      setFeeds(nextFeeds);
      void resolvedPorts?.storage.upsertFeed(updated).catch(() => {});
    },
    [resolvedPorts]
  );

  const renameFeed = useCallback(
    (feedId: string, title: string) => {
      const trimmed = title.trim();
      if (!trimmed) return;
      const target = feedsRef.current.find((f) => f.id === feedId);
      if (!target) return;
      const updated: Feed = { ...target, title: trimmed };
      const nextFeeds = feedsRef.current.map((f) => (f.id === feedId ? updated : f));
      feedsRef.current = nextFeeds;
      setFeeds(nextFeeds);
      void resolvedPorts?.storage.upsertFeed(updated).catch(() => {});
    },
    [resolvedPorts]
  );

  const exportSubscriptionsToOpml = useCallback(
    () => serializeOpml(groupsRef.current, feedsRef.current),
    []
  );

  const removeFeed = useCallback(
    (feedId: string) => {
      const nextFeeds = feedsRef.current.filter((f) => f.id !== feedId);
      feedsRef.current = nextFeeds;
      setFeeds(nextFeeds);
      const nextArticles = articlesRef.current.filter((a) => a.feedId !== feedId);
      articlesRef.current = nextArticles;
      setArticles(nextArticles);
      setSelectedFeedId((prev) => (prev === feedId ? null : prev));
      setFeedSyncStatus((prev) => {
        const next = { ...prev };
        delete next[feedId];
        return next;
      });
      void resolvedPorts?.storage.deleteFeed(feedId).catch(() => {});
    },
    [resolvedPorts]
  );

  const addSnippet = useCallback(
    (name: string, css: string) => {
      const id = `snippet-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const next: ThemeSnippet = {
        id,
        name: name.trim() || "自定义片段",
        css,
        enabled: true
      };
      setSnippets((prev) => [...prev, next]);
      void resolvedPorts?.storage.upsertSnippet(next).catch(() => {});
      return next;
    },
    [resolvedPorts]
  );

  const toggleSnippet = useCallback(
    (id: string) => {
      const target = snippetsRef.current.find((s) => s.id === id);
      if (!target) return;
      const updated = { ...target, enabled: !target.enabled };
      setSnippets((prev) => prev.map((s) => (s.id === id ? updated : s)));
      void resolvedPorts?.storage.upsertSnippet(updated).catch(() => {});
    },
    [resolvedPorts]
  );

  const updateSnippetCss = useCallback(
    (id: string, css: string) => {
      const target = snippetsRef.current.find((s) => s.id === id);
      if (!target) return;
      const updated = { ...target, css };
      setSnippets((prev) => prev.map((s) => (s.id === id ? updated : s)));
      void resolvedPorts?.storage.upsertSnippet(updated).catch(() => {});
    },
    [resolvedPorts]
  );

  const removeSnippet = useCallback(
    (id: string) => {
      setSnippets((prev) => prev.filter((s) => s.id !== id));
      void resolvedPorts?.storage.deleteSnippet(id).catch(() => {});
    },
    [resolvedPorts]
  );

  const saveActionRule = useCallback(
    (input: SaveActionRuleInput): ActionRule => {
      const now = Date.now();
      const existing = input.id
        ? actionRulesRef.current.find((r) => r.id === input.id)
        : undefined;
      const maxOrder = actionRulesRef.current.reduce(
        (max, r) => Math.max(max, r.sortOrder),
        0
      );
      const next: ActionRule = {
        id:
          existing?.id ??
          input.id ??
          `rule-${now.toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        name: input.name.trim() || "未命名规则",
        enabled: input.enabled ?? existing?.enabled ?? true,
        sortOrder: existing?.sortOrder ?? maxOrder + 1,
        matchMode: input.matchMode,
        conditions: input.conditions,
        actions: input.actions,
        feedIds: input.feedIds?.length ? [...input.feedIds] : undefined,
        groupIds: input.groupIds?.length ? [...input.groupIds] : undefined,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now
      };
      const nextRules = existing
        ? actionRulesRef.current.map((r) => (r.id === next.id ? next : r))
        : [...actionRulesRef.current, next];
      actionRulesRef.current = nextRules;
      setActionRules(nextRules);
      void resolvedPorts?.storage.upsertActionRule(next).catch(() => {});
      return next;
    },
    [resolvedPorts]
  );

  const toggleActionRule = useCallback(
    (ruleId: string) => {
      const target = actionRulesRef.current.find((r) => r.id === ruleId);
      if (!target) return;
      const updated: ActionRule = {
        ...target,
        enabled: !target.enabled,
        updatedAt: Date.now()
      };
      const nextRules = actionRulesRef.current.map((r) => (r.id === ruleId ? updated : r));
      actionRulesRef.current = nextRules;
      setActionRules(nextRules);
      void resolvedPorts?.storage.upsertActionRule(updated).catch(() => {});
    },
    [resolvedPorts]
  );

  const deleteActionRule = useCallback(
    (ruleId: string) => {
      const nextRules = actionRulesRef.current.filter((r) => r.id !== ruleId);
      actionRulesRef.current = nextRules;
      setActionRules(nextRules);
      void resolvedPorts?.storage.deleteActionRule(ruleId).catch(() => {});
    },
    [resolvedPorts]
  );

  const previewActionRuleMatches = useCallback(
    (draft: ActionRule): ActionRulePreview =>
      previewActionRule(draft, articlesRef.current, feedsRef.current),
    []
  );

  const applyActionRuleRetroactively = useCallback(
    (ruleId: string): number => {
      const rule = actionRulesRef.current.find((r) => r.id === ruleId);
      if (!rule || rule.actions.length === 0) return 0;

      const feedGroupById = new Map<string, string | null>();
      for (const feed of feedsRef.current) {
        feedGroupById.set(feed.id, feed.groupId);
      }

      const activeRule: ActionRule = { ...rule, enabled: true };
      const wantsRead = rule.actions.includes("mark_read");
      const wantsStar = rule.actions.includes("star");
      const wantsArchive = rule.actions.includes("archive");
      let updatedCount = 0;

      const nextArticles = articlesRef.current.map((article) => {
        if (!matchesActionRule(article, activeRule, feedGroupById.get(article.feedId))) {
          return article;
        }
        const nextRead = wantsRead ? true : article.isRead;
        const nextStarred = wantsStar ? true : article.isStarred;
        const nextArchived = wantsArchive ? true : Boolean(article.isArchived);
        const changed =
          nextRead !== article.isRead ||
          nextStarred !== article.isStarred ||
          nextArchived !== Boolean(article.isArchived);

        if (!changed) return article;
        updatedCount += 1;

        if (resolvedPorts) {
          if (nextRead !== article.isRead) {
            void resolvedPorts.storage.markArticleRead(article.id, nextRead).catch(() => {});
          }
          if (nextStarred !== article.isStarred) {
            void resolvedPorts.storage.toggleArticleStar(article.id, nextStarred).catch(() => {});
          }
          if (nextArchived !== Boolean(article.isArchived)) {
            void resolvedPorts.storage
              .toggleArticleArchive(article.id, nextArchived)
              .catch(() => {});
          }
        }

        return {
          ...article,
          isRead: nextRead,
          isStarred: nextStarred,
          isArchived: nextArchived
        };
      });

      if (updatedCount > 0) {
        articlesRef.current = nextArticles;
        setArticles(nextArticles);
      }
      return updatedCount;
    },
    [resolvedPorts]
  );

  const syncSingleFeedAndApply = useCallback(
    async (feed: Feed) => {
      if (!resolvedPorts) return;
      setFeedSyncStatus((prev) => ({
        ...prev,
        [feed.id]: { status: "syncing" }
      }));

      const outcome = await refreshSingleFeed({
        feed,
        ports: resolvedPorts,
        rsshubInstance: rsshubRef.current,
        actionRules: actionRulesRef.current
      });

      if (outcome.error) {
        setFeedSyncStatus((prev) => ({
          ...prev,
          [feed.id]: {
            status: "error",
            error: outcome.error,
            updatedAt: Date.now()
          }
        }));
        return;
      }

      setFeeds((prev) => prev.map((f) => (f.id === feed.id ? outcome.feed : f)));
      if (outcome.articles) {
        setArticles((prev) => mergeFeedArticles(prev, feed.id, outcome.articles!));
      }
      setFeedSyncStatus((prev) => ({
        ...prev,
        [feed.id]: { status: "idle", updatedAt: Date.now() }
      }));
    },
    [resolvedPorts]
  );

  const refreshFeed = useCallback(
    async (feedId: string) => {
      const target = feedsRef.current.find((f) => f.id === feedId);
      if (!target) return;
      await syncSingleFeedAndApply(target);
    },
    [syncSingleFeedAndApply]
  );

  const refreshAllFeeds = useCallback(async () => {
    if (!resolvedPorts || feedsRef.current.length === 0) return;
    setIsRefreshing(true);
    try {
      await runWithConcurrency(
        feedsRef.current,
        MAX_REFRESH_CONCURRENCY,
        async (feed) => {
          await syncSingleFeedAndApply(feed);
        }
      );
    } finally {
      setIsRefreshing(false);
    }
  }, [resolvedPorts, syncSingleFeedAndApply]);

  return {
    groups,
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
    preset,
    setPreset,
    colorScheme,
    setColorScheme,
    glassBlur,
    setGlassBlur,
    glassOpacity,
    setGlassOpacity,
    readingMeasure,
    setReadingMeasure,
    appearance,
    resetAppearance,
    snippets,
    setSnippets,
    addSnippet,
    toggleSnippet,
    updateSnippetCss,
    removeSnippet,
    actionRules,
    saveActionRule,
    toggleActionRule,
    deleteActionRule,
    previewActionRuleMatches,
    applyActionRuleRetroactively,
    toggleRead,
    toggleStar,
    toggleArchive,
    stepArticle,
    applyStarterPack,
    importSubscriptions,
    createGroup,
    renameGroup,
    deleteGroup,
    assignFeedGroup,
    renameFeed,
    removeFeed,
    exportSubscriptionsToOpml,
    isHydrated,
    isRefreshing,
    feedSyncStatus,
    refreshFeed,
    refreshAllFeeds
  };
}
