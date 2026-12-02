import { describe, expect, it } from "vitest";
import type { Article } from "@lantern/protocol";
import { filterArticlesByView, getResolvedPreviewUrl } from "./index.js";

describe("@lantern/app-state headless logic", () => {
  const sample: Article[] = [
    {
      id: "1",
      feedId: "f1",
      guid: "g1",
      title: "Unread article",
      url: "https://example.com/1",
      author: null,
      summary: "s1",
      contentHtml: "<p>1</p>",
      thumbnailUrl: null,
      publishedAt: 200,
      isRead: false,
      isStarred: false
    },
    {
      id: "2",
      feedId: "f1",
      guid: "g2",
      title: "Starred read article",
      url: "https://example.com/2",
      author: null,
      summary: "s2",
      contentHtml: "<p>2</p>",
      thumbnailUrl: null,
      publishedAt: 100,
      isRead: true,
      isStarred: true
    }
  ];

  it("filters unread and starred smart views without DOM", () => {
    expect(filterArticlesByView(sample, "unread").map((a) => a.id)).toEqual(["1"]);
    expect(filterArticlesByView(sample, "starred").map((a) => a.id)).toEqual(["2"]);
  });

  it("resolves rsshub:// preview URLs via @lantern/feed-engine", () => {
    expect(getResolvedPreviewUrl({ rawUrl: "rsshub://demo/route" })).toBe(
      "https://rsshub.botgrove.me/demo/route"
    );
  });
});
