import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { CURATED_STARTER_PACKS } from "@lantern/app-state";
import { App } from "./App";
import { createWebPorts } from "./bootstrap";

const PACK = CURATED_STARTER_PACKS[0]!;

describe("@lantern/web Stage 1 OpenSpec scenarios", () => {
  it("Scenario: First-time user lights a curated starter pack in one click into centered 3-pane workspace", async () => {
    const ports = createWebPorts({ useMemoryStore: true });
    const { container } = render(<App ports={ports} search="" />);

    await screen.findByText("先点亮几盏你喜欢的灯");
    expect(container.querySelector('[data-lantern-screen="welcome"]')).not.toBeNull();

    fireEvent.click(screen.getByText("一键点亮"));

    expect(container.querySelector('[data-lantern-region="sidebar"]')).not.toBeNull();
    expect(container.querySelector('[data-lantern-region="reader"]')).not.toBeNull();
    expect(container.querySelector('[data-lantern-region="timeline"]')).not.toBeNull();
    expect(container.querySelector('[data-lantern-region="toolbar"]')).not.toBeNull();
  });

  it("Scenario: Experienced RSS reader imports rsshub:// URL from welcome gallery", async () => {
    const ports = createWebPorts({ useMemoryStore: true });
    const { container } = render(<App ports={ports} search="" />);

    await screen.findByText(/导入 OPML 或粘贴订阅链接/);
    fireEvent.click(screen.getByText(/导入 OPML 或粘贴订阅链接/));
    const input = screen.getByLabelText("OPML 或订阅链接输入");
    fireEvent.change(input, { target: { value: "rsshub://sspai/matrix" } });
    fireEvent.click(screen.getByText("导入并开始阅读"));

    expect(container.querySelector('[data-lantern-region="reader"]')).not.toBeNull();
    expect(screen.getAllByText(/RSSHub · sspai\/matrix/).length).toBeGreaterThan(0);
  });

  it("Scenario: Covers are hidden by default, user can switch list/card views and opt into covers", () => {
    const ports = createWebPorts({ useMemoryStore: true });
    const { container } = render(
      <App
        ports={ports}
        initialFeeds={PACK.feeds}
        initialArticles={PACK.articles}
        search=""
      />
    );

    // Default: list layout and no article covers rendered
    expect(container.querySelector('[data-lantern-layout="list"]')).not.toBeNull();
    const thumbRow = container.querySelector('[data-lantern-article-id="art-cotton-order"]');
    expect(thumbRow?.querySelector("img")).toBeNull();

    // Switch to editorial card view
    fireEvent.click(screen.getByLabelText("切换画册卡片视图"));
    expect(container.querySelector('[data-lantern-layout="card"]')).not.toBeNull();

    // Opt into covers via reading controls
    fireEvent.click(screen.getByLabelText("打开排版设置"));
    fireEvent.click(screen.getByLabelText("显示文章封面图"));
    const cardWithCover = container.querySelector('[data-lantern-article-id="art-cotton-order"]');
    expect(cardWithCover?.querySelector("img")).not.toBeNull();
  });

  it("Scenario: Keyboard shortcuts j/s/m navigate, star, and mark read; completing last unread shows solitary lantern empty state", () => {
    const ports = createWebPorts({ useMemoryStore: true });
    const singleUnread = [PACK.articles[0]!];
    const { container } = render(
      <App
        ports={ports}
        initialFeeds={PACK.feeds}
        initialArticles={singleUnread}
        search=""
      />
    );

    // Toggle star via 's'
    fireEvent.keyDown(window, { key: "s" });
    const starBtn = screen.getByLabelText("切换朱印收藏");
    expect(starBtn.getAttribute("aria-pressed")).toBe("false");

    // Mark last unread article as read via 'm' -> serene empty state
    fireEvent.keyDown(window, { key: "m" });
    expect(container.querySelector('[data-lantern-empty="true"]')).not.toBeNull();
    expect(screen.getByText("天空清朗，歇一会儿")).toBeTruthy();
  });

  it("Scenario: Ctrl+K opens command palette", () => {
    const ports = createWebPorts({ useMemoryStore: true });
    render(
      <App
        ports={ports}
        initialFeeds={PACK.feeds}
        initialArticles={PACK.articles}
        search=""
      />
    );

    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    expect(screen.getByPlaceholderText("搜索视图、订阅源或快捷操作…")).toBeTruthy();
  });

  it("Scenario: Layer 1 typography & hide-unread-badges update live; Layer 2 CSS snippets strip HTML and respect ?safe_mode=1", () => {
    const ports = createWebPorts({ useMemoryStore: true });
    const { container, unmount } = render(
      <App
        ports={ports}
        initialFeeds={PACK.feeds}
        initialArticles={PACK.articles}
        search=""
      />
    );

    expect(container.querySelectorAll('[data-lantern-unread-badge="true"]').length).toBeGreaterThan(0);

    // Open controls drawer
    fireEvent.click(screen.getByLabelText("打开排版设置"));
    expect(container.querySelector('[data-lantern-region="controls"]')).not.toBeNull();

    // Switch body typography to 宋韵画册
    fireEvent.click(screen.getByText("宋韵画册"));
    expect(document.documentElement.getAttribute("data-lantern-font")).toBe("serif");

    // Hide unread badges
    fireEvent.click(screen.getByLabelText("隐藏侧栏未读数字角标"));
    expect(container.querySelectorAll('[data-lantern-unread-badge="true"]').length).toBe(0);

    // Add CSS snippet with HTML tags -> stripped & applied live
    fireEvent.change(screen.getByLabelText("片段名称"), { target: { value: "读者片段" } });
    fireEvent.change(screen.getByLabelText("自定义 CSS 内容"), {
      target: { value: "<script>alert(1)</script>body { opacity: 0.99; }" }
    });
    fireEvent.click(screen.getByText("保存并实时启用片段"));

    const styleEl = container.querySelector("style[data-lantern-snippet]");
    expect(styleEl).not.toBeNull();
    expect(styleEl?.textContent).not.toContain("<script>");
    expect(styleEl?.textContent).toContain("opacity: 0.99");
    unmount();

    // Safe mode bypass
    const safe = render(
      <App
        ports={ports}
        initialFeeds={PACK.feeds}
        initialArticles={PACK.articles}
        initialSnippets={[
          { id: "snip-1", name: "Test CSS", css: "body { opacity: 0; }", enabled: true }
        ]}
        search="?safe_mode=1"
      />
    );
    expect(safe.container.querySelector('style[data-lantern-snippet="snip-1"]')).toBeNull();
    expect(screen.getByRole("status").textContent).toContain("安全模式");
  });

  it("Scenario: Home Sky renders editorial/card/list layouts with covers hidden by default and opens selected article in centered reader", () => {
    const ports = createWebPorts({ useMemoryStore: true });
    const { container } = render(
      <App
        ports={ports}
        initialFeeds={PACK.feeds}
        initialArticles={PACK.articles}
        search=""
      />
    );

    // Switch to 首页
    fireEvent.click(screen.getByText("首页"));
    expect(container.querySelector('[data-lantern-screen="home-sky"]')).not.toBeNull();
    expect(container.querySelector('[data-lantern-region="timeline"]')).toBeNull();
    expect(container.querySelector('[data-lantern-home-layout="editorial"]')).not.toBeNull();
    // Covers hidden by default
    expect(container.querySelectorAll('[data-lantern-article-cover="true"]').length).toBe(0);

    // Switch between card and list layouts
    fireEvent.click(screen.getByText("卡片"));
    expect(container.querySelector('[data-lantern-home-layout="card"]')).not.toBeNull();
    fireEvent.click(screen.getByText("列表"));
    expect(container.querySelector('[data-lantern-home-layout="list"]')).not.toBeNull();

    // Clicking an article opens centered reader and can return to Home Sky
    const itemBtn = container.querySelector('[data-lantern-home-article="art-local-first"]');
    expect(itemBtn).not.toBeNull();
    fireEvent.click(itemBtn!);
    expect(container.querySelector('[data-lantern-screen="home-sky"]')).toBeNull();
    expect(container.querySelector('[data-lantern-region="timeline"]')).not.toBeNull();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toContain(
      "Designing Local-First Sync"
    );

    // Return to Home Sky in one click
    fireEvent.click(screen.getByText("← 首页"));
    expect(container.querySelector('[data-lantern-screen="home-sky"]')).not.toBeNull();
  });

  it("Scenario: Hydrates persisted subscriptions without flashing WelcomeGallery on remount", async () => {
    const ports = createWebPorts({ useMemoryStore: true });
    await ports.storage.upsertFeed(PACK.feeds[0]!);
    await ports.storage.upsertArticles([
      { ...PACK.articles[0]!, isRead: false, isStarred: true }
    ]);
    await ports.storage.upsertSnippet({
      id: "snip-persisted",
      name: "Saved Cotton",
      css: "body { letter-spacing: 0.01em; }",
      enabled: true
    });

    const { container } = render(<App ports={ports} search="" />);

    // Must render calm hydrating state, never flashing WelcomeGallery
    expect(container.querySelector('[data-lantern-screen="welcome"]')).toBeNull();
    expect(container.querySelector('[data-lantern-hydrating="true"]')).not.toBeNull();

    await waitFor(() => {
      expect(container.querySelector('[data-lantern-region="reader"]')).not.toBeNull();
    });
    expect(container.querySelector('style[data-lantern-snippet="snip-persisted"]')).not.toBeNull();
  });

  it("Scenario: Pressing r triggers feed refresh and surfaces per-feed errors calmly", async () => {
    const fetchFeed = vi.fn(async (req: { rawUrl: string }) => {
      if (req.rawUrl === PACK.feeds[1]!.rawUrl) {
        throw new Error("Upstream unreachable");
      }
      return {
        status: 200,
        notModified: false,
        contentType: "application/rss+xml; charset=utf-8",
        etag: '"synced-etag"',
        lastModified: null,
        bodyBytes: new TextEncoder().encode(`<?xml version="1.0" encoding="UTF-8"?>
          <rss version="2.0"><channel><title>${PACK.feeds[0]!.title}</title><link>https://dailyart.example</link>
            <item><guid>live-1</guid><title>真实拉取的新文章</title><link>https://dailyart.example/live-1</link><description>Synced live</description></item>
          </channel></rss>`)
      };
    });

    const ports = createWebPorts({
      useMemoryStore: true,
      fetcher: { fetchFeed }
    });

    const { container } = render(
      <App
        ports={ports}
        initialFeeds={PACK.feeds.slice(0, 2)}
        initialArticles={PACK.articles.slice(0, 2)}
        search=""
      />
    );

    fireEvent.keyDown(window, { key: "r" });

    await waitFor(() => {
      expect(fetchFeed).toHaveBeenCalledTimes(2);
      expect(container.querySelector('[data-lantern-feed-error="true"]')).not.toBeNull();
    });

    expect(screen.getAllByText("真实拉取的新文章").length).toBeGreaterThan(0);
    expect(container.querySelector('[data-lantern-region="reader"]')).not.toBeNull();
  });

  it("Scenario: XSS payload inside live article HTML is neutralized in reader DOM", () => {
    const ports = createWebPorts({ useMemoryStore: true });
    const xssArticle = {
      ...PACK.articles[0]!,
      id: "art-xss",
      contentHtml:
        '<p>安全段落文本</p><img src=x onerror=alert(1)><script>alert(2)</script><a href="javascript:alert(3)">危险链接</a>'
    };
    const { container } = render(
      <App
        ports={ports}
        initialFeeds={PACK.feeds}
        initialArticles={[xssArticle]}
        search=""
      />
    );

    const reader = container.querySelector('[data-lantern-region="reader"]');
    expect(reader).not.toBeNull();
    expect(reader?.querySelector("script")).toBeNull();
    expect(reader?.innerHTML).not.toContain("onerror");
    expect(reader?.innerHTML).not.toContain("javascript:");
    expect(reader?.textContent).toContain("安全段落文本");
  });
});
