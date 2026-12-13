import { fireEvent, render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FeedLogo, resolveFaviconUrl } from "./FeedLogo";

describe("FeedLogo & resolveFaviconUrl", () => {
  it("skips non-public placeholder domains and resolves real publisher domains to favicons", () => {
    expect(resolveFaviconUrl("https://dailyart.example", "https://dailyart.example/feed.xml")).toBeNull();
    expect(resolveFaviconUrl("http://localhost:5173")).toBeNull();
    expect(resolveFaviconUrl(null, "rsshub://sspai/matrix")).toBeNull();

    expect(resolveFaviconUrl("https://sspai.com/matrix", "rsshub://sspai/matrix")).toBe(
      "https://www.google.com/s2/favicons?domain=sspai.com&sz=64"
    );
    expect(resolveFaviconUrl(null, "https://daringfireball.net/feeds/main")).toBe(
      "https://www.google.com/s2/favicons?domain=daringfireball.net&sz=64"
    );
  });

  it("renders a clean monogram tile when domain is non-public or favicon fails to load", () => {
    const demo = render(
      <FeedLogo title="DailyArt 工艺笔记" siteUrl="https://dailyart.example" />
    );
    expect(demo.container.querySelector('[data-lantern-feed-logo="monogram"]')?.textContent).toBe("D");

    const live = render(
      <FeedLogo title="少数派 · Matrix 精选" siteUrl="https://sspai.com/matrix" />
    );
    const img = live.container.querySelector("img");
    expect(img).not.toBeNull();
    expect(live.container.querySelector('[data-lantern-feed-logo="favicon"]')).not.toBeNull();

    fireEvent.error(img!);
    expect(live.container.querySelector('[data-lantern-feed-logo="monogram"]')?.textContent).toBe("少");
  });
});
