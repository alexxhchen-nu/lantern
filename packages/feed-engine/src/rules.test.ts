import { describe, expect, it } from "vitest";
import type { ActionRule, Article, Feed } from "@lantern/protocol";
import {
  applyRulesToArticle,
  evaluateRulesOnArticles,
  MAX_RULE_REGEX_LENGTH,
  matchesActionRule,
  previewActionRule,
  validateRuleCondition
} from "./rules.js";

function makeArticle(id: string, overrides: Partial<Article> = {}): Article {
  return {
    id,
    feedId: "feed-1",
    guid: `guid-${id}`,
    title: "Weekly Design Digest",
    url: `https://example.com/articles/${id}`,
    author: "Alice",
    summary: "Quiet software craft and local-first architecture.",
    contentHtml: "<p>Body</p>",
    thumbnailUrl: null,
    publishedAt: 1_700_000_000_000,
    isRead: false,
    isStarred: false,
    isArchived: false,
    ...overrides
  };
}

function makeRule(overrides: Partial<ActionRule> = {}): ActionRule {
  return {
    id: "rule-1",
    name: "Filter Sponsored",
    enabled: true,
    sortOrder: 1,
    matchMode: "all",
    conditions: [{ field: "title", operator: "contains", value: "Sponsored" }],
    actions: ["archive"],
    createdAt: 1000,
    updatedAt: 1000,
    ...overrides
  };
}

describe("@lantern/feed-engine declarative action rules", () => {
  it("Scenario: Matching multi-condition rule filters promotional digest entries", () => {
    const rule = makeRule({
      groupIds: ["tech-news"],
      matchMode: "all",
      conditions: [
        { field: "title", operator: "contains", value: "Sponsored" },
        { field: "author", operator: "not_contains", value: "Editor" }
      ],
      actions: ["archive"]
    });

    const matched = makeArticle("a1", {
      title: "Weekly Sponsored Tooling Roundup",
      author: "Bot"
    });
    const excludedByAuthor = makeArticle("a2", {
      title: "Weekly Sponsored Tooling Roundup",
      author: "Chief Editor"
    });
    const wrongGroup = makeArticle("a3", {
      title: "Weekly Sponsored Tooling Roundup",
      author: "Bot"
    });

    expect(matchesActionRule(matched, rule, "tech-news")).toBe(true);
    expect(matchesActionRule(excludedByAuthor, rule, "tech-news")).toBe(false);
    expect(matchesActionRule(wrongGroup, rule, "design")).toBe(false);
  });

  it("supports any-mode, starts_with, url matching, and valid regex", () => {
    const rule = makeRule({
      matchMode: "any",
      conditions: [
        { field: "url", operator: "starts_with", value: "https://ads.example.com" },
        { field: "title", operator: "regex", value: "^\\[AD\\]\\s+" }
      ],
      actions: ["mark_read", "archive"]
    });

    expect(
      matchesActionRule(
        makeArticle("u1", { url: "https://ads.example.com/promo", title: "Normal" }),
        rule,
        null
      )
    ).toBe(true);
    expect(
      matchesActionRule(makeArticle("r1", { title: "[ad] Sponsor Post" }), rule, null)
    ).toBe(true);
    expect(
      matchesActionRule(makeArticle("n1", { title: "Deep Local-First Essay" }), rule, null)
    ).toBe(false);
  });

  it("Scenario: Invalid or oversized regex condition fails safely without crashing ingest", () => {
    const badSyntax = validateRuleCondition({
      field: "title",
      operator: "regex",
      value: "[abc"
    });
    expect(badSyntax.ok).toBe(false);

    const oversized = validateRuleCondition({
      field: "title",
      operator: "regex",
      value: "a".repeat(MAX_RULE_REGEX_LENGTH + 1)
    });
    expect(oversized.ok).toBe(false);

    const brokenRule = makeRule({
      conditions: [{ field: "title", operator: "regex", value: "[abc" }]
    });
    const article = makeArticle("safe-1");
    expect(() => matchesActionRule(article, brokenRule, null)).not.toThrow();
    expect(matchesActionRule(article, brokenRule, null)).toBe(false);
    expect(applyRulesToArticle(article, [brokenRule], null)).toEqual(article);
  });

  it("accumulates actions in sortOrder for newly ingested articles", () => {
    const rules = [
      makeRule({
        id: "r2",
        sortOrder: 2,
        conditions: [{ field: "title", operator: "contains", value: "[AD]" }],
        actions: ["archive"]
      }),
      makeRule({
        id: "r1",
        sortOrder: 1,
        conditions: [{ field: "title", operator: "contains", value: "Release Note" }],
        actions: ["mark_read", "star"]
      })
    ];

    const out = evaluateRulesOnArticles(
      [
        makeArticle("new-1", { title: "v2.1 Release Note" }),
        makeArticle("new-2", { title: "[AD] Sponsor Post" }),
        makeArticle("new-3", { title: "Quiet Craft Essay" })
      ],
      rules,
      null
    );

    expect(out[0]?.isRead).toBe(true);
    expect(out[0]?.isStarred).toBe(true);
    expect(out[0]?.isArchived).toBe(false);
    expect(out[1]?.isArchived).toBe(true);
    expect(out[2]?.isRead).toBe(false);
  });

  it("Scenario: Previewing a rule counts existing matches without modifying stored articles", () => {
    const feeds: Pick<Feed, "id" | "groupId">[] = [{ id: "feed-1", groupId: "tech" }];
    const storedArticles = [
      makeArticle("p1", { title: "Weekly Digest #1", isArchived: false }),
      makeArticle("p2", { title: "Weekly Digest #2", isArchived: false }),
      makeArticle("p3", { title: "Daily Essay", isArchived: false })
    ];
    const draftRule = makeRule({
      enabled: false,
      conditions: [{ field: "title", operator: "contains", value: "Weekly" }],
      actions: ["archive"]
    });

    const preview = previewActionRule(draftRule, storedArticles, feeds);
    expect(preview.matchCount).toBe(2);
    expect(preview.matchedArticleIds).toEqual(["p1", "p2"]);
    expect(preview.sampleTitles).toEqual(["Weekly Digest #1", "Weekly Digest #2"]);
    expect(storedArticles.every((a) => !a.isArchived)).toBe(true);
  });
});
