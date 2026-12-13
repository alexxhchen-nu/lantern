import type { Article, Feed } from "@lantern/protocol";
import { parseOpml, resolveFeedUrl } from "@lantern/feed-engine";

export interface StarterPack {
  id: string;
  title: string;
  subtitle: string;
  featured?: boolean;
  feeds: readonly Feed[];
  articles: readonly Article[];
}

const NOW = 1796256000000;
const MIN = 60_000;
const HOUR = 60 * MIN;

export const CURATED_STARTER_PACKS: readonly StarterPack[] = [
  {
    id: "design-craft",
    title: "设计 × 独立思考",
    subtitle: "8 盏精选灯 · 中英双语深度长文与工艺笔记",
    featured: true,
    feeds: [
      {
        id: "feed-dailyart",
        title: "DailyArt 工艺笔记",
        rawUrl: "https://dailyart.example/feed.xml",
        siteUrl: "https://dailyart.example",
        groupId: "design",
        etag: null,
        lastModified: null,
        lastFetchedAt: NOW
      },
      {
        id: "feed-localfirst",
        title: "Local-First Weekly",
        rawUrl: "https://localfirst.example/rss",
        siteUrl: "https://localfirst.example",
        groupId: "engineering",
        etag: null,
        lastModified: null,
        lastFetchedAt: NOW
      },
      {
        id: "feed-sspai",
        title: "少数派 · Matrix 精选",
        rawUrl: "rsshub://sspai/matrix",
        siteUrl: "https://sspai.com/matrix",
        groupId: "culture",
        etag: null,
        lastModified: null,
        lastFetchedAt: NOW
      }
    ],
    articles: [
      {
        id: "art-cotton-order",
        feedId: "feed-dailyart",
        guid: "art-cotton-order",
        title: "纯白棉纸上的留白秩序：为什么安静的阅读器不需要多余框线",
        url: "https://dailyart.example/cotton-order",
        author: "DailyArt 工艺笔记",
        summary: "控件退到视线边缘，让文字和留白成为绝对主角。",
        contentHtml:
          "<p>好的阅读界面应当像一张干净的棉质画纸：你第一眼只看到文字本身，控件退到视线边缘，不抢戏，也不靠一堆灰色卡片和粗描边刷存在感。</p><blockquote>每一篇你主动订阅的文章，都是远方点亮、安静升上你天空的一盏孔明灯。读完之后，轻手放它飘远。</blockquote><p>把主阅读画布放在屏幕正中央，左侧是极轻的目录，右侧是无框线排版队列；常用动作收进正文底部中央一枚半透明悬浮胶囊里，随时呼出、随时退场。</p>",
        thumbnailUrl: "/brand/lantern-solitary.webp",
        publishedAt: NOW - 18 * MIN,
        isRead: false,
        isStarred: true
      },
      {
        id: "art-local-first",
        feedId: "feed-localfirst",
        guid: "art-local-first",
        title: "Designing Local-First Sync with IndexedDB and Zero Mandatory Servers",
        url: "https://localfirst.example/zero-server-rss",
        author: "Local-First Weekly",
        summary: "无缩略图文章自动横向铺满，不留空框；离线可读与零账号门槛同样重要。",
        contentHtml:
          "<p>Local-first software keeps your subscriptions and reading state on your own device by default. When network access drops on a flight or train, every article you already fetched stays instantaneously readable.</p><p>With clean port boundaries between protocol, feed engine, storage, and app-state, optional sync adapters can plug in later without forcing accounts on day one.</p>",
        thumbnailUrl: null,
        publishedAt: NOW - HOUR,
        isRead: false,
        isStarred: false
      },
      {
        id: "art-cjk-typeset",
        feedId: "feed-sspai",
        guid: "art-cjk-typeset",
        title: "中英混排网页排版实践：Newsreader、思源宋体与行宽 39rem",
        url: "https://sspai.com/post/cjk-typeset",
        author: "少数派 · Matrix 精选",
        summary: "合理的行高与字阶比例，让长文阅读在桌面与移动端同样从容。",
        contentHtml:
          "<p>中英混排最容易失衡的地方在于西文字母与汉字的视觉重心差。将英文衬线 Newsreader 与思源宋体配对作为标题，再以人文无衬线承接长文正文，能在画册感与现代清晰度之间找到平衡。</p><p>行宽收在 39rem 左右时，每行恰好落在 32 到 36 个汉字，眼球回扫自然轻松。</p>",
        thumbnailUrl: "/brand/lantern-trio.webp",
        publishedAt: NOW - 3 * HOUR,
        isRead: false,
        isStarred: false
      },
      {
        id: "art-calm-cadence",
        feedId: "feed-dailyart",
        guid: "art-calm-cadence",
        title: "Headspace 宁静设计拆解：克制节奏与零焦虑引导体验",
        url: "https://dailyart.example/calm-cadence",
        author: "DailyArt 工艺笔记",
        summary: "已读条目柔化字重并撤去圆点，状态层次一眼分明。",
        contentHtml:
          "<p>高频日常工具的动效必须短促且随时可打断，而情绪留白只留给欢迎与读完清空这两处安静时刻。</p>",
        thumbnailUrl: null,
        publishedAt: NOW - 16 * HOUR,
        isRead: true,
        isStarred: false
      }
    ]
  },
  {
    id: "tech-ai",
    title: "科技与 AI 观察",
    subtitle: "10 盏精选灯 · 工程师博客与一线研究周报",
    feeds: [
      {
        id: "feed-systems",
        title: "Systems & Craft",
        rawUrl: "https://systems.example/rss.xml",
        siteUrl: "https://systems.example",
        groupId: "engineering",
        etag: null,
        lastModified: null,
        lastFetchedAt: NOW
      },
      {
        id: "feed-hn-digest",
        title: "RSSHub · HN 每日精选",
        rawUrl: "rsshub://hackernews/best",
        siteUrl: "https://news.ycombinator.com",
        groupId: "engineering",
        etag: null,
        lastModified: null,
        lastFetchedAt: NOW
      }
    ],
    articles: [
      {
        id: "art-edge-workers",
        feedId: "feed-systems",
        guid: "art-edge-workers",
        title: "Thin Edge Proxies: Keeping Client Readers Fast and Stateless",
        url: "https://systems.example/thin-edge-proxies",
        author: "Systems & Craft",
        summary: "把复杂状态留在客户端本地，边缘代理只负责安全转发与条件缓存。",
        contentHtml:
          "<p>A thin stateless proxy eliminates database lock-in while solving browser CORS constraints cleanly. Conditional GET headers keep bandwidth minimal.</p>",
        thumbnailUrl: null,
        publishedAt: NOW - 45 * MIN,
        isRead: false,
        isStarred: false
      },
      {
        id: "art-rsshub-routes",
        feedId: "feed-hn-digest",
        guid: "art-rsshub-routes",
        title: "用 rsshub:// 协议统一订阅多平台内容源",
        url: "https://docs.rsshub.app",
        author: "RSSHub · HN 每日精选",
        summary: "一等支持 rsshub:// 路由，切换实例无需逐条修改订阅地址。",
        contentHtml:
          "<p>在数据库与 OPML 中始终保留原始 rsshub:// 协议，仅在真正抓取时按用户配置的实例地址展开，迁移实例只需改一处设置。</p>",
        thumbnailUrl: null,
        publishedAt: NOW - 2 * HOUR,
        isRead: false,
        isStarred: true
      }
    ]
  },
  {
    id: "humanities-gallery",
    title: "人文与生活画册",
    subtitle: "6 盏精选灯 · 摄影、书评与城市漫步",
    feeds: [
      {
        id: "feed-monograph",
        title: "纸上漫游 · Monograph",
        rawUrl: "https://monograph.example/feed",
        siteUrl: "https://monograph.example",
        groupId: "culture",
        etag: null,
        lastModified: null,
        lastFetchedAt: NOW
      }
    ],
    articles: [
      {
        id: "art-paper-light",
        feedId: "feed-monograph",
        guid: "art-paper-light",
        title: "从宣纸到屏幕：为什么物理纸张的漫反射让人更愿意读完长文",
        url: "https://monograph.example/paper-light",
        author: "纸上漫游 · Monograph",
        summary: "克制的颗粒质感与足够的行距，让屏幕不再像一盏刺眼的灯箱。",
        contentHtml:
          "<p>纸张之所以温和，是因为它不急着把所有信息同时推到你眼前。保留呼吸空间，阅读才会重新变成一种享受。</p>",
        thumbnailUrl: "/brand/lantern-trio.webp",
        publishedAt: NOW - 90 * MIN,
        isRead: false,
        isStarred: false
      }
    ]
  }
];

export interface ParsedImportResult {
  feeds: Feed[];
  articles: Article[];
  groupNames?: Map<string, string>;
}

function makeSlug(input: string, index: number): string {
  const clean = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);
  return clean ? `imported-${clean}-${index}` : `imported-feed-${index}`;
}

/**
 * Lightweight OPML XML and direct URL (`rsshub://` or `http(s)://`) importer.
 * Zero DOM dependency so it runs cleanly in web, desktop, mobile, and tests.
 */
export function parseSubscriptionsInput(
  rawInput: string,
  now: number = Date.now()
): ParsedImportResult {
  const trimmed = rawInput.trim();
  if (!trimmed) return { feeds: [], articles: [] };

  const entries: Array<{
    title: string;
    rawUrl: string;
    siteUrl: string | null;
    groupId: string;
  }> = [];

  const groupNames = new Map<string, string>();
  if (trimmed.includes("<outline")) {
    const opmlXml = /<opml\b/i.test(trimmed)
      ? trimmed
      : `<opml version="2.0"><body>${trimmed}</body></opml>`;
    const parsedOpml = parseOpml(opmlXml);
    for (const item of parsedOpml.feeds) {
      const groupSlug = item.groupName
        ? item.groupName
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "") || "imported"
        : "imported";
      if (item.groupName && !groupNames.has(groupSlug)) {
        groupNames.set(groupSlug, item.groupName);
      }
      entries.push({
        title: item.title,
        rawUrl: item.rawUrl,
        siteUrl: item.siteUrl,
        groupId: groupSlug
      });
    }
  } else {
    const seen = new Set<string>();
    const lines = trimmed
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    for (const line of lines) {
      if (!/^(https?:\/\/|rsshub:\/\/)/i.test(line)) continue;
      const key = line.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      const displayTitle = line.startsWith("rsshub://")
        ? `RSSHub · ${line.slice("rsshub://".length)}`
        : line.replace(/^https?:\/\//i, "").replace(/\/.*$/, "");
      entries.push({
        title: displayTitle,
        rawUrl: line,
        siteUrl: line.startsWith("http") ? line : null,
        groupId: "imported"
      });
    }
  }

  const feeds: Feed[] = [];
  const articles: Article[] = [];

  entries.forEach((entry, idx) => {
    const id = makeSlug(entry.title, idx + 1);
    const resolved = resolveFeedUrl(entry.rawUrl);
    feeds.push({
      id,
      title: entry.title,
      rawUrl: entry.rawUrl,
      siteUrl: entry.siteUrl,
      groupId: entry.groupId,
      etag: null,
      lastModified: null,
      lastFetchedAt: now
    });
    articles.push({
      id: `${id}-welcome`,
      feedId: id,
      guid: `${id}-welcome`,
      title: `${entry.title} 已加入你的天幕`,
      url: entry.siteUrl ?? resolved,
      author: entry.title,
      summary: `已解析订阅地址 ${resolved}，后续同步将自动拉取最新文章。`,
      contentHtml: `<p>已成功导入订阅源 <strong>${entry.title}</strong>。</p><p>原始地址：<code>${entry.rawUrl}</code><br/>解析地址：<code>${resolved}</code></p>`,
      thumbnailUrl: null,
      publishedAt: now - idx * 60_000,
      isRead: false,
      isStarred: false
    });
  });

  return { feeds, articles, groupNames };
}
