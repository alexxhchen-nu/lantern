# Product

<!-- impeccable:product-schema 1 -->

## Platform

adaptive

## Stack

已通过 [ADR-0003](docs/adr/0003-stage1-tech-stack.md) 定案：Monorepo 4 共享包（`packages/protocol`、`packages/feed-engine`、`packages/storage-dexie`、`packages/app-state`）+ 2 独立 Cloudflare Worker（`apps/web` React 19 + TypeScript + Vite 静态托管，`apps/proxy` 独立 Hono 薄代理），pnpm workspace + TypeScript Project References 强制单向依赖，Vitest + Playwright 测试。

Decided in [ADR-0003](docs/adr/0003-stage1-tech-stack.md): 4-package TypeScript monorepo + 2 independent Cloudflare Workers (`apps/web` React 19 + Vite static assets, `apps/proxy` standalone Hono proxy), Vitest + Playwright.

## Users

1. **日常中英双语深度读者（核心种子用户）**：寻找 Folo 替代品，日常高频阅读中文与英文博客、技术文章及自建 `rsshub://` 订阅源，重视安静沉浸阅读、键盘效率与本地可控。
2. **从未用过 RSS 的轻度大众读者（增长受众）**：被信息流噪音困扰，需要零术语、零服务器配置、开箱即读的极简入门引导（如精选推荐包或一键导入）。

1. **Daily bilingual power readers**: Replacing Folo for everyday Chinese/English reading and `rsshub://` feeds; value calm focus, keyboard speed, and local ownership.
2. **Casual / first-time readers new to RSS**: Overwhelmed by algorithmic feeds; need zero-jargon, zero-server onboarding to start reading immediately.

## Product Purpose

打造一款安静、可控、人人零服务器即可上手的全平台本地优先阅读器（桌面 Web 起步，演进至浏览器插件、桌面端、iOS 与 Android）。成功标准：新读者 1 分钟内无门槛开始阅读；深度读者可零焦虑替代 Folo 完成每日中英阅读与 `rsshub://` 订阅管理。

Build a calm, local-first, cross-platform reader that anyone can use with zero server setup (starting on desktop Web, expanding to browser extension, desktop, iOS, and Android). Success means a first-time reader starts reading within 1 minute without RSS jargon, while power readers replace Folo effortlessly.

## Positioning

- **人人零服务器默认起步 + 三档可选同步**：默认纯本地存储与本机/免费中转抓取；跨设备同步按需选择个人云（iCloud / WebDAV）或自托管后端（Miniflux / FreshRSS），绝不强迫普通人自建服务器。
- **原生 `rsshub://` 协议一等公民**：订阅原样保存 `rsshub://`，抓取时动态改写到配置实例，密钥永远留在代理端不入浏览器。
- **Obsidian 式全界面三层开放主题**：普通人用预设与滑块调参，极客可用可开关 CSS 片段与未来主题包定制全界面，并带安全模式一键兜底。

## Operating Context

- 阶段 1 主场景为桌面浏览器（Chrome / Firefox / Safari，最小宽度 960px，兼容 1024/1280/1440）；未来扩展至浏览器插件、桌面端及 iOS / Android 并遵循各平台原生交互习惯。
- 仓库采用 OpenSpec 2.2.0 规格驱动开发（`openspec/`），重要架构决策记在 `docs/adr/`，每次会话更新 `WORKLOG.md`。
- 默认 RSSHub 实例主机名为 `rsshub.botgrove.me`（不含密钥，密钥由 Worker 服务端环境变量持有）。

## Capabilities and Constraints

- **已确认核心能力**：三栏阅读流（订阅分组树、三行带缩略图时间线、阅读区含衬线选项）、OPML 导入与密钥参数自动剥离、原生 `rsshub://` 校验解析、快捷键（`j`、`k`、`s`、`m`、`o`、`Esc`）、本地优先持久化（`StorageAdapter`）、可插拔抓取通道（`FeedFetcher`）与三层主题开放（阶段 1 交付第 1、2 层，阶段 2 交付主题包）。
- **硬约束**：无获批 OpenSpec 变更不写功能代码；严禁密钥入库或暴露到浏览器；正文 HTML 必须经 DOMPurify 清洗；Worker 代理必须防 SSRF、限响应体积并转发条件 GET（ETag / 304）。
- **明确未决事项**：中英混排字体系统待专题轮次定案；轻度大众用户的首次引导与默认精选源策略待首条 OpenSpec 提案细化。

## Brand Commitments

- 产品名称：**Lantern（灯笼）**（原型文件内保留定名前称呼「清流」，正式产品与文档统一使用 Lantern）。
- 语言与定位：中文优先、中英双语并重；面向普通读者时隐藏技术术语（如避免在入门流程直抛 XML / RSSHub / CORS 等词）。
- 视觉与设计权威独立记录在 [`DESIGN.md`](DESIGN.md) 与 [ADR-0004](docs/adr/0004-theme-and-design-system.md)。

## Evidence on Hand

- 可点击本地原型：[`prototype/index.html`](prototype/index.html)（77/77 交互校验通过，191 项对比度均 >= 4.5:1，纯模拟数据，详见 [`prototype/NOTES.md`](prototype/NOTES.md)）。
- 9 款阅读器机制调研：[`research/rss-reader-mechanisms.md`](research/rss-reader-mechanisms.md) 与 [`research/NOTES.md`](research/NOTES.md)。
- 原型截图：[`docs/screenshots/`](docs/screenshots/)。
- **当前空缺（不得编造）**：尚无真实线上用户数据、尚无生产部署、尚无第三方评测或用户证言。

## Product Principles

1. **安静克制优先于信息堆砌**：阅读器是私人画册与书桌，不是催人清空红点的收件箱。
2. **零门槛入门，渐进式深度**：新手零配置 1 分钟开读；高手可解锁快捷键、RSSHub、CSS 片段与自托管同步。
3. **本地优先与数据主权**：默认离线可读、导出自由（OPML），不把用户锁死在任何闭源云服务。
4. **全平台内核统一、外壳顺应原生**：领域逻辑与状态跨端共享，交互体验尊重每个操作系统的原生习惯。

## Accessibility & Inclusion

- 全部正文与界面文字对比度须达到 WCAG AA `>= 4.5:1`（延续 [`prototype/contrast.py`](prototype/contrast.py) 实测标准）。
- 完整支持键盘导航、原生 `<dialog>` 焦点陷阱、`Esc` 焦点回归、清晰焦点环，以及 `prefers-reduced-transparency` 与 `prefers-reduced-motion` 自动降级。
