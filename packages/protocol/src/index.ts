export interface Group {
  id: string;
  name: string;
  parentId: string | null;
  sortOrder: number;
}

export interface Feed {
  id: string;
  title: string;
  /** Raw feed URL: preserves rsshub:// until fetch time */
  rawUrl: string;
  siteUrl: string | null;
  groupId: string | null;
  etag: string | null;
  lastModified: string | null;
  lastFetchedAt: number | null;
}

export interface Article {
  /** Stable dedupe key derived from SHA256(feedId + guidOrLink) */
  id: string;
  feedId: string;
  guid: string;
  title: string;
  url: string | null;
  author: string | null;
  summary: string;
  contentHtml: string;
  thumbnailUrl: string | null;
  publishedAt: number;
  isRead: boolean;
  isStarred: boolean;
  isArchived?: boolean;
}

export interface ThemeSnippet {
  id: string;
  name: string;
  css: string;
  enabled: boolean;
}

export interface ConditionalGetHeaders {
  etag?: string | null;
  lastModified?: string | null;
}

export interface FetchFeedRequest {
  rawUrl: string;
  rsshubInstance?: string;
  conditional?: ConditionalGetHeaders;
}

export interface FetchFeedResponse {
  status: number;
  notModified: boolean;
  contentType: string | null;
  bodyBytes: Uint8Array | null;
  etag: string | null;
  lastModified: string | null;
}

export interface FeedFetcher {
  fetchFeed(req: FetchFeedRequest): Promise<FetchFeedResponse>;
}

export type RuleField = "title" | "summary" | "author" | "url";
export type RuleOperator = "contains" | "not_contains" | "starts_with" | "regex";
export type RuleMatchMode = "all" | "any";
export type RuleActionType = "mark_read" | "star" | "archive";

export interface RuleCondition {
  field: RuleField;
  operator: RuleOperator;
  value: string;
  caseSensitive?: boolean;
}

export interface ActionRule {
  id: string;
  name: string;
  enabled: boolean;
  sortOrder: number;
  matchMode: RuleMatchMode;
  conditions: RuleCondition[];
  actions: RuleActionType[];
  feedIds?: string[];
  groupIds?: string[];
  createdAt: number;
  updatedAt: number;
}

export interface StorageAdapter {
  listGroups(): Promise<Group[]>;
  upsertGroup(group: Group): Promise<void>;
  deleteGroup(groupId: string): Promise<void>;
  listFeeds(): Promise<Feed[]>;
  upsertFeed(feed: Feed): Promise<void>;
  deleteFeed(feedId: string): Promise<void>;
  listArticles(feedId?: string): Promise<Article[]>;
  upsertArticles(articles: Article[]): Promise<void>;
  markArticleRead(articleId: string, isRead: boolean): Promise<void>;
  toggleArticleStar(articleId: string, isStarred: boolean): Promise<void>;
  toggleArticleArchive(articleId: string, isArchived: boolean): Promise<void>;
  listSnippets(): Promise<ThemeSnippet[]>;
  upsertSnippet(snippet: ThemeSnippet): Promise<void>;
  deleteSnippet(snippetId: string): Promise<void>;
  listActionRules(): Promise<ActionRule[]>;
  upsertActionRule(rule: ActionRule): Promise<void>;
  deleteActionRule(ruleId: string): Promise<void>;
}

export type FeedSyncState = "idle" | "syncing" | "error";

export interface FeedSyncStatus {
  status: FeedSyncState;
  error?: string;
  updatedAt?: number;
}

export interface ProxyErrorResponse {
  ok: false;
  error: string;
  code?: string;
}

export interface SyncAdapter {
  readonly kind: "local" | "personal-cloud" | "miniflux";
  syncNow(): Promise<{ syncedAt: number }>;
}

export interface ProxyHealthResponse {
  ok: true;
  service: "lantern-proxy";
}

export type ThemePreset = "museum" | "cotton" | "ivory" | "celadon" | "bamboo";
export type ColorSchemePreference = "light" | "dark" | "system";
export type ResolvedColorScheme = "light" | "dark";
export type ReaderBodyFont = "sans" | "serif" | "wenkai";
export type TimelineLayout = "list" | "card";

export interface AppearancePreferences {
  preset: ThemePreset;
  colorScheme: ColorSchemePreference;
  glassBlur: number;
  glassOpacity: number;
  readingMeasure: number;
  bodyFont: ReaderBodyFont;
  fontScale: number;
  hideUnreadBadges: boolean;
  showCovers: boolean;
  timelineLayout: TimelineLayout;
}
