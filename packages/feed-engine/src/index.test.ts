import { describe, expect, it } from "vitest";
import { DEFAULT_RSSHUB_INSTANCE, resolveFeedUrl } from "./index.js";

describe("@lantern/feed-engine", () => {
  it("expands rsshub:// routes against the default instance", () => {
    expect(resolveFeedUrl("rsshub://github/issue/follow/follow")).toBe(
      `${DEFAULT_RSSHUB_INSTANCE}/github/issue/follow/follow`
    );
  });

  it("leaves standard https:// URLs unchanged", () => {
    expect(resolveFeedUrl("https://example.com/feed.xml")).toBe(
      "https://example.com/feed.xml"
    );
  });
});
