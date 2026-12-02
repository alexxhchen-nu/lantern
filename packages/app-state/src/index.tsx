import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import type {
  Article,
  Feed,
  FeedFetcher,
  StorageAdapter,
  SyncAdapter,
  ThemeSnippet
} from "@lantern/protocol";
import { resolveFeedUrl } from "@lantern/feed-engine";

export type SmartView = "unread" | "today" | "starred";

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
  view: SmartView
): Article[] {
  if (view === "unread") return articles.filter((a) => !a.isRead);
  if (view === "starred") return articles.filter((a) => a.isStarred);
  return [...articles];
}

export function getResolvedPreviewUrl(feed: Pick<Feed, "rawUrl">, instance?: string): string {
  return resolveFeedUrl(feed.rawUrl, instance);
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
