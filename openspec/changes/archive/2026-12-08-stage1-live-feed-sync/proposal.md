# Proposal: Stage 1 Live Feed Sync（真实 RSS / `rsshub://` 抓源与 Dexie 持久化）

## Why

阶段 1 的纯白棉纸居中阅读器、`HomeSkyView` 首页画册与轻动效已经完成，但当前所有订阅与阅读状态仍只保存在 React 内存中（刷新即丢失），`apps/web/src/bootstrap.ts` 中的 `createMockFetcher()` 仅返回静态 `304`，`apps/proxy` 尚未提供真实抓源路由，`packages/feed-engine` 也尚未接入多编码解码、订阅解析与文章去重，同时 `apps/web/src/App.tsx` 仍以简单正则替代专业 HTML 清洗。接入真实 RSS / `rsshub://` 抓取管线、安全代理与 Dexie 本地持久化后，Lantern 才成为可日常使用的本地优先 RSS 阅读器。

Stage 1's web reader UI and Home Sky overview are in place, yet workspace state still lives solely in React memory, `apps/web` uses a static 304 mock fetcher, `apps/proxy` lacks a feed fetch route, `packages/feed-engine` lacks real parsing/charset/dedupe logic, and `App.tsx` uses a naive regex HTML strip. Implementing live RSS / `rsshub://` fetching, a hardened thin proxy, and Dexie persistence turns Lantern into a usable local-first reader.

## What Changes

- **`packages/feed-engine` 纯解析与去重引擎**：接入基于 `TextDecoder` 的中文多编码解码（UTF-8 / GBK / GB18030）、基于 `feedsmith` 的 RSS 2.0 / Atom / RDF / JSON Feed 解析、Web Crypto `SHA256(feedId + guidOrLink)` 稳定去重，以及保留 `rsshub://` 原始协议的纯函数 OPML 解析。
- **`apps/proxy` 安全抓源接口**：新增受恒定时间 Bearer 鉴权保护的 `GET /api/fetch`，集成 SSRF 防护（含重定向逐跳校验、5 MiB 响应体上限与请求超时）、条件 GET（`If-None-Match` / `If-Modified-Since` 与 `304` 透传）、仅限受信任 RSSHub 主机（默认 `rsshub.botgrove.me`）的服务端 `RSSHUB_ACCESS_KEY` 隔离注入，以及按客户端限流。
- **`packages/protocol`、`packages/storage-dexie`、`packages/app-state` 持久化与刷新编排**：补齐 `StorageAdapter` 的订阅级联删除、CSS 片段删除与无损文章合并（二次入库保留既有 `isRead` 与 `isStarred`）；`useLanternWorkspace` 接入 `LanternPorts` 实现启动异步水合（暴露 `isHydrated` 避免首屏闪现欢迎页）、写穿 Dexie 持久化，以及并发受限且单源错误隔离的多源刷新编排。
- **`apps/web` 组合根、安全清洗与刷新交互**：新增 `WorkerProxyFetcher` 对接 `apps/proxy`（支持环境变量或本机 `localStorage` 配置代理地址、令牌与 RSSHub 实例，严禁令牌入库；测试与离线模式保留 `MockFetcher`）；使用 `DOMPurify` 替换正则 `stripDangerousHtml` 清洗外部正文；在侧栏/底栏、命令面板与 `r` 快捷键接入刷新触发及单源错误提示。

## Capabilities

### New Capabilities

- `feed-parsing-and-dedupe`: 纯函数订阅字节解码（UTF-8 / GBK / GB18030）、RSS/Atom/RDF/JSON Feed 解析、确定性 SHA-256 文章去重与 OPML 原始协议解析。
- `proxy-feed-fetching`: 经 Bearer 鉴权的 `GET /api/fetch` 代理抓源、SSRF 与重定向安全防护、条件 GET / 304 透传、受信任 RSSHub 服务端密钥隔离注入及客户端限流。
- `local-persistence-and-sync`: Dexie 本地存储水合与无损写穿持久化、并发受限且单源错误隔离的刷新编排、`DOMPurify` 外部 HTML 安全清洗与 Web 代理连接配置。

### Modified Capabilities

- `proxy-service-foundation`: 扩展恒定时间 Bearer 鉴权中间件的保护范围，使其除 `/api/protected/*` 外同样覆盖 `/api/fetch`（`/api/health` 保持免鉴权）。

## Impact

- **受影响包与应用 / Affected packages & apps**：`packages/protocol`、`packages/feed-engine`、`packages/storage-dexie`、`packages/app-state`、`apps/proxy`、`apps/web`。
- **新增依赖 / New dependencies**：`packages/feed-engine` 引入 `feedsmith`；`apps/web` 引入 `dompurify`（及类型声明 `@types/dompurify`）。
- **API 与边界 / API & boundaries**：严格遵循 [ADR-0003](../../../docs/adr/0003-stage1-tech-stack.md) 单向依赖约束、`CODING_STANDARDS.md`（禁止密钥入库、禁止 `transition-all`）与 `DESIGN.md`（纯白棉纸秩序与无框提示）。
- **不涉及范围 / Out of scope**：阶段 2 跨设备云同步与 Miniflux 后端、浏览器插件抓源、Service Worker 后台定时轮询。
