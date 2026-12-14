import type {
  ActionRule,
  Article,
  Feed,
  RuleCondition,
  RuleField
} from "@lantern/protocol";

export const MAX_RULE_REGEX_LENGTH = 200;
const MAX_PREVIEW_SAMPLES = 5;

export type RuleConditionValidation =
  | { ok: true }
  | { ok: false; error: string };

export interface ActionRulePreview {
  matchCount: number;
  matchedArticleIds: string[];
  sampleTitles: string[];
}

export function validateRuleCondition(
  condition: RuleCondition
): RuleConditionValidation {
  const trimmed = condition.value.trim();
  if (!trimmed) {
    return { ok: false, error: "匹配关键词或表达式不能为空" };
  }
  if (condition.operator === "regex") {
    if (condition.value.length > MAX_RULE_REGEX_LENGTH) {
      return {
        ok: false,
        error: `正则表达式长度不能超过 ${MAX_RULE_REGEX_LENGTH} 个字符`
      };
    }
    try {
      new RegExp(condition.value, condition.caseSensitive ? "" : "i");
    } catch {
      return { ok: false, error: "正则表达式语法无效，请检查括号或转义符" };
    }
  }
  return { ok: true };
}

function readArticleField(
  article: Pick<Article, "title" | "summary" | "author" | "url">,
  field: RuleField
): string {
  switch (field) {
    case "title":
      return article.title ?? "";
    case "summary":
      return article.summary ?? "";
    case "author":
      return article.author ?? "";
    case "url":
      return article.url ?? "";
  }
}

function matchesCondition(
  article: Pick<Article, "title" | "summary" | "author" | "url">,
  condition: RuleCondition
): boolean {
  const validation = validateRuleCondition(condition);
  if (!validation.ok) return false;

  const rawField = readArticleField(article, condition.field);
  const rawNeedle = condition.value;

  if (condition.operator === "regex") {
    try {
      const re = new RegExp(rawNeedle, condition.caseSensitive ? "" : "i");
      return re.test(rawField);
    } catch {
      return false;
    }
  }

  const haystack = condition.caseSensitive ? rawField : rawField.toLowerCase();
  const needle = condition.caseSensitive ? rawNeedle : rawNeedle.toLowerCase();

  switch (condition.operator) {
    case "contains":
      return haystack.includes(needle);
    case "not_contains":
      return !haystack.includes(needle);
    case "starts_with":
      return haystack.startsWith(needle);
  }
}

function isArticleInScope(
  articleFeedId: string,
  rule: Pick<ActionRule, "feedIds" | "groupIds">,
  feedGroupId: string | null | undefined
): boolean {
  const hasFeedScope = (rule.feedIds?.length ?? 0) > 0;
  const hasGroupScope = (rule.groupIds?.length ?? 0) > 0;
  if (!hasFeedScope && !hasGroupScope) return true;
  if (hasFeedScope && rule.feedIds!.includes(articleFeedId)) return true;
  if (hasGroupScope && feedGroupId && rule.groupIds!.includes(feedGroupId)) {
    return true;
  }
  return false;
}

export function matchesActionRule(
  article: Pick<Article, "feedId" | "title" | "summary" | "author" | "url">,
  rule: ActionRule,
  feedGroupId?: string | null
): boolean {
  if (!rule.enabled) return false;
  if (rule.conditions.length === 0) return false;
  if (!isArticleInScope(article.feedId, rule, feedGroupId)) return false;

  if (rule.matchMode === "any") {
    return rule.conditions.some((cond) => matchesCondition(article, cond));
  }
  return rule.conditions.every((cond) => matchesCondition(article, cond));
}

export function applyRulesToArticle(
  article: Article,
  rules: readonly ActionRule[],
  feedGroupId?: string | null
): Article {
  if (rules.length === 0) return article;
  const ordered = [...rules].sort((a, b) => a.sortOrder - b.sortOrder);

  let isRead = article.isRead;
  let isStarred = article.isStarred;
  let isArchived = Boolean(article.isArchived);
  let touched = false;

  for (const rule of ordered) {
    if (!matchesActionRule(article, rule, feedGroupId)) continue;
    for (const action of rule.actions) {
      if (action === "mark_read" && !isRead) {
        isRead = true;
        touched = true;
      } else if (action === "star" && !isStarred) {
        isStarred = true;
        touched = true;
      } else if (action === "archive" && !isArchived) {
        isArchived = true;
        touched = true;
      }
    }
  }

  if (!touched) return article;
  return {
    ...article,
    isRead,
    isStarred,
    isArchived
  };
}

export function evaluateRulesOnArticles(
  articles: readonly Article[],
  rules: readonly ActionRule[],
  feedGroupId?: string | null
): Article[] {
  if (articles.length === 0 || rules.length === 0) return [...articles];
  return articles.map((article) => applyRulesToArticle(article, rules, feedGroupId));
}

export function previewActionRule(
  rule: ActionRule,
  articles: readonly Article[],
  feeds: readonly Pick<Feed, "id" | "groupId">[]
): ActionRulePreview {
  const feedGroupById = new Map<string, string | null>();
  for (const feed of feeds) {
    feedGroupById.set(feed.id, feed.groupId);
  }

  const activeDraft: ActionRule = { ...rule, enabled: true };
  const matchedArticleIds: string[] = [];
  const sampleTitles: string[] = [];

  for (const article of articles) {
    if (matchesActionRule(article, activeDraft, feedGroupById.get(article.feedId))) {
      matchedArticleIds.push(article.id);
      if (sampleTitles.length < MAX_PREVIEW_SAMPLES) {
        sampleTitles.push(article.title);
      }
    }
  }

  return {
    matchCount: matchedArticleIds.length,
    matchedArticleIds,
    sampleTitles
  };
}
