import type { Feed } from "@lantern/protocol";

export const DEFAULT_RSSHUB_INSTANCE = "https://rsshub.botgrove.me";

/**
 * Resolves a stored feed URL at fetch time.
 * Keeps rsshub:// raw in storage and expands only when fetching.
 */
export function resolveFeedUrl(
  rawUrl: string,
  rsshubInstance: string = DEFAULT_RSSHUB_INSTANCE
): string {
  const trimmed = rawUrl.trim();
  if (trimmed.startsWith("rsshub://")) {
    const route = trimmed.slice("rsshub://".length).replace(/^\/+/, "");
    const base = rsshubInstance.replace(/\/+$/, "");
    return `${base}/${route}`;
  }
  return trimmed;
}

/**
 * Normalizes a feed's raw URL for deduplication.
 */
export function getFeedDedupeSource(feed: Pick<Feed, "rawUrl">): string {
  return feed.rawUrl.trim().toLowerCase();
}

export { detectCharset, decodeFeedBytes } from "./decode.js";
export { computeArticleId, parseFeedBytes, type ParseFeedResult } from "./parse.js";
export {
  parseOpml,
  serializeOpml,
  type OpmlFeedEntry,
  type ParsedOpmlResult
} from "./opml.js";
export {
  MAX_RULE_REGEX_LENGTH,
  applyRulesToArticle,
  evaluateRulesOnArticles,
  matchesActionRule,
  previewActionRule,
  validateRuleCondition,
  type ActionRulePreview,
  type RuleConditionValidation
} from "./rules.js";
