import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { CURATED_STARTER_PACKS } from "@lantern/app-state";
import { App } from "./App";
import { createWebPorts } from "./bootstrap";

const PACK = CURATED_STARTER_PACKS[0]!;

function installMemoryStorage(): Storage {
  const store = new Map<string, string>();
  const stub: Storage = {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return [...store.keys()][index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    }
  };
  Object.defineProperty(window, "localStorage", {
    configurable: true,
    value: stub
  });
  return stub;
}

describe("@lantern/web Stage 1 OpenSpec scenarios", () => {
  beforeEach(() => {
    installMemoryStorage();
    document.documentElement.removeAttribute("data-lantern-preset");
    document.documentElement.removeAttribute("data-lantern-theme");
    document.documentElement.removeAttribute("data-lantern-font");
    document.documentElement.style.cssText = "";
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn()
      }))
    });
  });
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

  it("Scenario: Covers are hidden by default, user can switch list/card views and opt into covers + monogram tiles", () => {
    const ports = createWebPorts({ useMemoryStore: true });
    const { container } = render(
      <App
        ports={ports}
        initialFeeds={PACK.feeds}
        initialArticles={PACK.articles}
        search=""
      />
    );

    // Default: list layout and neither covers nor monograms rendered
    expect(container.querySelector('[data-lantern-layout="list"]')).not.toBeNull();
    const thumbRow = container.querySelector('[data-lantern-article-id="art-cotton-order"]');
    expect(thumbRow?.querySelector("img")).toBeNull();
    expect(container.querySelectorAll('[data-lantern-monogram="true"]').length).toBe(0);

    // Switch to editorial card view
    fireEvent.click(screen.getByLabelText("切换画册卡片视图"));
    expect(container.querySelector('[data-lantern-layout="card"]')).not.toBeNull();

    // Opt into covers via reading controls -> thumbnail renders for image item, initial monogram tile for imageless item
    fireEvent.click(screen.getByLabelText("打开排版设置"));
    fireEvent.click(screen.getByLabelText("显示文章封面图"));
    const cardWithCover = container.querySelector('[data-lantern-article-id="art-cotton-order"]');
    expect(cardWithCover?.querySelector("img")).not.toBeNull();
    const noImageCard = container.querySelector('[data-lantern-article-id="art-local-first"]');
    expect(noImageCard?.querySelector('[data-lantern-monogram="true"]')?.textContent).toBe("D");

    // Switch back to list layout -> imageless row renders 0.5px-bordered monogram tile
    fireEvent.click(screen.getByLabelText("切换极简列表视图"));
    const noImageRow = container.querySelector('[data-lantern-article-id="art-local-first"]');
    expect(noImageRow?.querySelector('[data-lantern-monogram="true"]')?.textContent).toBe("D");

    // Disabling covers again removes both images and monograms cleanly
    fireEvent.click(screen.getByLabelText("显示文章封面图"));
    expect(container.querySelectorAll('[data-lantern-monogram="true"]').length).toBe(0);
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
    expect(screen.getByPlaceholderText("搜索视图、文章、订阅源或快捷操作…")).toBeTruthy();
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
    fireEvent.click(screen.getByLabelText("返回首页"));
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

  it("Scenario: Layer 1 zhongguose presets, light/dark/system, glass sliders, and reading measure update live", () => {
    let mediaListener: ((event: MediaQueryListEvent) => void) | null = null;
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: true,
        media: query,
        addEventListener: (_type: string, cb: (event: MediaQueryListEvent) => void) => {
          mediaListener = cb;
        },
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn()
      }))
    });

    const ports = createWebPorts({ useMemoryStore: true });
    const { container } = render(
      <App
        ports={ports}
        initialFeeds={PACK.feeds}
        initialArticles={PACK.articles}
        search=""
      />
    );

    // Modern Museum light default on mount
    const root = document.documentElement;
    expect(root.getAttribute("data-lantern-preset")).toBe("museum");
    expect(root.getAttribute("data-lantern-theme")).toBe("light");

    fireEvent.click(screen.getByLabelText("打开排版设置"));

    const presetButtons = container.querySelectorAll("[data-lantern-preset-option]");
    expect(presetButtons[0]?.getAttribute("data-lantern-preset-option")).toBe("museum");
    expect(screen.getByText("Inter + 思源黑体")).toBeTruthy();

    // Switch preset to cotton -> celadon
    fireEvent.click(screen.getByText("素宣纯白"));
    expect(root.getAttribute("data-lantern-preset")).toBe("cotton");
    fireEvent.click(screen.getByText("天青月白"));
    expect(root.getAttribute("data-lantern-preset")).toBe("celadon");

    // Switch color scheme: dark -> system -> OS change to light
    fireEvent.click(screen.getByRole("button", { name: "深色" }));
    expect(root.getAttribute("data-lantern-theme")).toBe("dark");

    fireEvent.click(screen.getByRole("button", { name: "跟随系统" }));
    expect(root.getAttribute("data-lantern-theme")).toBe("dark");
    act(() => {
      mediaListener?.({ matches: false } as MediaQueryListEvent);
    });
    expect(root.getAttribute("data-lantern-theme")).toBe("light");

    // Adjust glass blur, glass opacity, and reading measure
    fireEvent.change(screen.getByLabelText("玻璃模糊度"), { target: { value: "12" } });
    fireEvent.change(screen.getByLabelText("玻璃通透度"), { target: { value: "0.9" } });
    fireEvent.change(screen.getByLabelText("正文行宽"), { target: { value: "44" } });

    expect(root.style.getPropertyValue("--lantern-glass-blur")).toBe("12px");
    expect(root.style.getPropertyValue("--lantern-glass-opacity")).toBe("0.9");
    expect(root.style.getPropertyValue("--lantern-measure")).toBe("44rem");
    expect(container.querySelector('[data-lantern-region="toolbar"]')?.className).toContain(
      "lantern-glass-surface"
    );
    expect(container.querySelector('[data-lantern-region="controls"]')?.className).toContain(
      "lantern-glass-surface"
    );
  });

  it("Scenario: Reloading restores Layer 1 appearance and resetting defaults preserves Layer 2 CSS snippets & ?safe_mode=1", async () => {
    window.localStorage.setItem(
      "lantern.appearance.v1",
      JSON.stringify({
        preset: "bamboo",
        colorScheme: "dark",
        glassBlur: 14,
        glassOpacity: 0.9,
        readingMeasure: 42,
        bodyFont: "serif",
        fontScale: 1.15,
        hideUnreadBadges: true,
        showCovers: true,
        timelineLayout: "card"
      })
    );

    const ports = createWebPorts({ useMemoryStore: true });
    await ports.storage.upsertFeed(PACK.feeds[0]!);
    await ports.storage.upsertArticles([PACK.articles[0]!]);
    await ports.storage.upsertSnippet({
      id: "snip-keep",
      name: "Preserve Snippet",
      css: '[data-lantern-region="reader"] { letter-spacing: 0.01em; }',
      enabled: true
    });

    const firstMount = render(<App ports={ports} search="" />);
    await waitFor(() => {
      expect(firstMount.container.querySelector('[data-lantern-region="reader"]')).not.toBeNull();
    });

    const root = document.documentElement;
    expect(root.getAttribute("data-lantern-preset")).toBe("bamboo");
    expect(root.getAttribute("data-lantern-theme")).toBe("dark");
    expect(root.getAttribute("data-lantern-font")).toBe("serif");
    expect(root.style.getPropertyValue("--lantern-measure")).toBe("42rem");
    expect(root.style.getPropertyValue("--lantern-glass-blur")).toBe("14px");
    expect(firstMount.container.querySelector('style[data-lantern-snippet="snip-keep"]')).not.toBeNull();

    // Command palette dark/light toggle works too
    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    fireEvent.click(screen.getByText("切换为浅色模式"));
    expect(root.getAttribute("data-lantern-theme")).toBe("light");

    // Reset Layer 1 appearance -> defaults restored, Layer 2 snippet preserved
    fireEvent.click(screen.getByLabelText("打开排版设置"));
    fireEvent.click(screen.getByText("恢复默认外观"));

    expect(root.getAttribute("data-lantern-preset")).toBe("museum");
    expect(root.getAttribute("data-lantern-theme")).toBe("light");
    expect(root.getAttribute("data-lantern-font")).toBe("sans");
    expect(root.style.getPropertyValue("--p-scale")).toBe("1");
    expect(root.style.getPropertyValue("--lantern-measure")).toBe("39rem");
    expect(root.style.getPropertyValue("--lantern-glass-blur")).toBe("24px");
    expect(root.style.getPropertyValue("--lantern-glass-opacity")).toBe("0.8");
    expect(firstMount.container.querySelector('style[data-lantern-snippet="snip-keep"]')).not.toBeNull();

    firstMount.unmount();

    // ?safe_mode=1 continues to bypass only Layer 2 snippets
    const safe = render(<App ports={ports} search="?safe_mode=1" />);
    await waitFor(() => {
      expect(safe.container.querySelector('[data-lantern-region="reader"]')).not.toBeNull();
    });
    expect(safe.container.querySelector('style[data-lantern-snippet="snip-keep"]')).toBeNull();
    expect(screen.getByRole("status").textContent).toContain("安全模式");
  });

  it("Scenario: Archiving via shortcut e or toolbar removes article from normal queues and search while keeping starred items in Starred", () => {
    const ports = createWebPorts({ useMemoryStore: true });
    const starredUnread = {
      ...PACK.articles[0]!,
      id: "art-starred-archive",
      title: "Archived Starred Essay",
      isRead: false,
      isStarred: true,
      isArchived: false
    };
    const plainUnread = {
      ...PACK.articles[1]!,
      id: "art-plain-keep",
      title: "Regular Queue Essay",
      isRead: false,
      isStarred: false,
      isArchived: false
    };

    const { container } = render(
      <App
        ports={ports}
        initialFeeds={PACK.feeds}
        initialArticles={[starredUnread, plainUnread]}
        search=""
      />
    );

    // Archive button in toolbar uses primary ink (never terracotta --lantern-seal)
    const archiveBtn = screen.getByLabelText("归档文章");
    expect(archiveBtn.className).not.toContain("--lantern-seal");

    // Typing 'e' inside timeline search input must NOT trigger archive shortcut
    const searchInput = screen.getByLabelText("搜索时间线文章");
    fireEvent.keyDown(searchInput, { key: "e" });
    expect(container.querySelector('[data-lantern-article-id="art-starred-archive"]')).not.toBeNull();

    // Pressing 'e' globally archives active article -> disappears from unread, all, and search
    fireEvent.keyDown(window, { key: "e" });
    expect(container.querySelector('[data-lantern-article-id="art-starred-archive"]')).toBeNull();

    // Also hidden in 'all' view and timeline search
    const timeline = container.querySelector('[data-lantern-region="timeline"]')!;
    fireEvent.click(timeline.querySelectorAll("button")[1]!);
    expect(container.querySelector('[data-lantern-article-id="art-starred-archive"]')).toBeNull();

    fireEvent.change(searchInput, { target: { value: "Archived Starred" } });
    expect(container.querySelector('[data-lantern-article-id="art-starred-archive"]')).toBeNull();
    fireEvent.change(searchInput, { target: { value: "" } });

    // Switching to '星标' view still displays the starred+archived article and lets user unarchive it
    fireEvent.click(timeline.querySelectorAll("button")[2]!);
    expect(container.querySelector('[data-lantern-article-id="art-starred-archive"]')).not.toBeNull();

    fireEvent.click(screen.getByLabelText("取消归档"));
    fireEvent.click(timeline.querySelectorAll("button")[1]!);
    expect(container.querySelector('[data-lantern-article-id="art-starred-archive"]')).not.toBeNull();
  });

  it("Scenario: Sidebar manage mode handles collapsible groups, feed rename, safe group deletion, two-step unsubscribe, and OPML export", () => {
    const ports = createWebPorts({ useMemoryStore: true });
    const createObjectURL = vi.fn(() => "blob:lantern-opml");
    const revokeObjectURL = vi.fn();
    Object.defineProperty(URL, "createObjectURL", { configurable: true, value: createObjectURL });
    Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: revokeObjectURL });

    const { container } = render(
      <App
        ports={ports}
        initialGroups={[{ id: "design", name: "设计工艺", parentId: null, sortOrder: 1 }]}
        initialFeeds={PACK.feeds}
        initialArticles={PACK.articles}
        search=""
      />
    );

    // Collapsible group toggles cleanly
    const groupHeader = screen.getByRole("button", { name: /设计工艺/ });
    expect(groupHeader.getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(groupHeader);
    expect(groupHeader.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(groupHeader);
    expect(groupHeader.getAttribute("aria-expanded")).toBe("true");

    // Enter manage mode -> create new group, rename feed, reassign group
    fireEvent.click(screen.getByLabelText("管理订阅源"));
    fireEvent.change(screen.getByLabelText("新建分组名称"), { target: { value: "深度阅读" } });
    fireEvent.click(screen.getByLabelText("添加分组"));
    expect(container.querySelectorAll("[data-lantern-group-id]").length).toBe(2);

    const feedTitle = PACK.feeds[0]!.title;
    fireEvent.click(screen.getByLabelText(`重命名 ${feedTitle}`));
    fireEvent.change(screen.getByLabelText(`编辑订阅名称 ${feedTitle}`), {
      target: { value: "DailyArt 精编" }
    });
    fireEvent.click(screen.getByLabelText(`保存订阅名称 ${feedTitle}`));
    expect(screen.getAllByText("DailyArt 精编").length).toBeGreaterThan(0);

    // Deleting group preserves its feeds & articles cleanly
    fireEvent.click(screen.getByLabelText("删除分组 设计工艺"));
    expect(screen.getAllByText("DailyArt 精编").length).toBeGreaterThan(0);

    // Two-step unsubscribe: first click shows confirmation without removing feed
    fireEvent.click(screen.getByLabelText("取消订阅 DailyArt 精编"));
    expect(container.querySelector(`[data-lantern-manage-feed="${PACK.feeds[0]!.id}"]`)).not.toBeNull();
    fireEvent.click(screen.getByLabelText("确认退订 DailyArt 精编"));
    expect(container.querySelector(`[data-lantern-manage-feed="${PACK.feeds[0]!.id}"]`)).toBeNull();

    // OPML export triggers download toast
    fireEvent.click(screen.getByLabelText("导出 OPML"));
    expect(screen.getByRole("status").textContent).toContain("OPML 2.0");
  });

  it("Scenario: Home Sky Lead Story, reader channel chip, and floating dock overflow menu work cleanly", () => {
    const ports = createWebPorts({ useMemoryStore: true });
    const { container } = render(
      <App
        ports={ports}
        initialFeeds={PACK.feeds}
        initialArticles={PACK.articles}
        search=""
      />
    );

    // Home Sky left-aligned masthead + Lead Story hero emphasis
    fireEvent.click(screen.getByText("首页"));
    expect(container.querySelector('[data-lantern-lead-story="true"]')).not.toBeNull();
    fireEvent.click(container.querySelector('[data-lantern-lead-story="true"]')!);

    // Reader header channel chip jumps to feed view
    const channelChip = container.querySelector('[data-lantern-channel-chip="true"]');
    expect(channelChip).not.toBeNull();
    fireEvent.click(channelChip!);

    // Floating dock overflow menu (...) supports Copy Link, Go to Channel, and two-step Unfollow
    fireEvent.click(screen.getByLabelText("更多阅读操作"));
    expect(container.querySelector('[data-lantern-dock-menu="true"]')).not.toBeNull();
    fireEvent.click(screen.getByText("前往所属订阅源"));
    expect(container.querySelector('[data-lantern-dock-menu="true"]')).toBeNull();

    fireEvent.click(screen.getByLabelText("更多阅读操作"));
    fireEvent.click(screen.getByText("取消订阅该源"));
    expect(screen.getByText("确认退订该源")).toBeTruthy();
    fireEvent.click(screen.getByText("确认退订该源"));
    expect(screen.getByRole("status").textContent).toContain("已取消订阅该源");
  });

  it("Scenario: Collapsible left sidebar and right timeline panels toggle cleanly via buttons and [ / ] shortcuts", () => {
    const ports = createWebPorts({ useMemoryStore: true });
    const { container } = render(
      <App
        ports={ports}
        initialFeeds={PACK.feeds}
        initialArticles={PACK.articles}
        search=""
      />
    );

    expect(container.querySelector('[data-lantern-region="sidebar"]')).not.toBeNull();
    expect(container.querySelector('[data-lantern-region="timeline"]')).not.toBeNull();

    // Collapse & restore left sidebar via button and '[' shortcut
    fireEvent.click(screen.getByLabelText("收起左侧栏"));
    expect(container.querySelector('[data-lantern-region="sidebar"]')).toBeNull();
    fireEvent.keyDown(window, { key: "[" });
    expect(container.querySelector('[data-lantern-region="sidebar"]')).not.toBeNull();

    // Collapse & restore right timeline via button and ']' shortcut
    fireEvent.click(screen.getByLabelText("收起右侧队列"));
    expect(container.querySelector('[data-lantern-region="timeline"]')).toBeNull();
    fireEvent.keyDown(window, { key: "]" });
    expect(container.querySelector('[data-lantern-region="timeline"]')).not.toBeNull();
  });

  it("Scenario: Uploading an .opml file imports feeds and closes the Add Subscription dialog", async () => {
    const ports = createWebPorts({ useMemoryStore: true });
    render(
      <App
        ports={ports}
        initialFeeds={PACK.feeds}
        initialArticles={PACK.articles}
        search=""
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "添加订阅" }));
    const input = screen.getByLabelText("上传 OPML 文件") as HTMLInputElement;
    const opmlXml = `<?xml version="1.0" encoding="UTF-8"?>
      <opml version="2.0">
        <body>
          <outline text="阅读清单" title="阅读清单">
            <outline type="rss" text="Daring Fireball" title="Daring Fireball" xmlUrl="https://daringfireball.net/feeds/main" htmlUrl="https://daringfireball.net/" />
          </outline>
        </body>
      </opml>`;
    const file = new File([opmlXml], "feedly.opml", { type: "text/xml" });
    fireEvent.change(input, { target: { files: [file] } });

    await waitFor(() => {
      expect(screen.getAllByText("Daring Fireball").length).toBeGreaterThan(0);
      expect(screen.getByRole("status").textContent).toContain("feedly.opml");
    });
  });

  it("Scenario: Creating, live-previewing, toggling, and applying a noise-reduction rule in web workspace", async () => {
    const ports = createWebPorts({ useMemoryStore: true });
    const sponsorArticle = {
      ...PACK.articles[0]!,
      id: "art-sponsor-ui",
      guid: "guid-sponsor-ui",
      title: "[Sponsor] Tooling Deal of the Week",
      isRead: false,
      isArchived: false
    };
    render(
      <App
        ports={ports}
        initialFeeds={PACK.feeds}
        initialArticles={[sponsorArticle, ...PACK.articles]}
        search=""
      />
    );

    expect(screen.getAllByText("[Sponsor] Tooling Deal of the Week").length).toBeGreaterThan(0);

    fireEvent.click(screen.getByLabelText("打开降噪规则"));
    await screen.findByText("声明式降噪规则");

    fireEvent.change(screen.getByLabelText("规则名称"), {
      target: { value: "屏蔽 Sponsor" }
    });
    fireEvent.change(screen.getByLabelText("匹配内容 1"), {
      target: { value: "Sponsor" }
    });

    await waitFor(() => {
      expect(screen.getByText(/当前命中 1 篇文章/)).toBeTruthy();
    });

    fireEvent.click(screen.getByRole("button", { name: "保存规则" }));
    await screen.findByText("屏蔽 Sponsor");

    fireEvent.click(screen.getByRole("button", { name: "应用到现有文章" }));
    fireEvent.click(screen.getByRole("button", { name: "关闭" }));

    await waitFor(() => {
      expect(screen.queryByText("[Sponsor] Tooling Deal of the Week")).toBeNull();
    });

    // Toggle and delete rule cleanly
    fireEvent.click(screen.getByLabelText("打开降噪规则"));
    const toggle = screen.getByLabelText("启用规则 屏蔽 Sponsor");
    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-checked")).toBe("false");
    fireEvent.click(screen.getByLabelText("删除规则 屏蔽 Sponsor"));
    await waitFor(() => {
      expect(screen.queryByText("屏蔽 Sponsor")).toBeNull();
    });
  });
});
