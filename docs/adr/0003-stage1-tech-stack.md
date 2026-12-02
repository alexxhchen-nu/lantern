# ADR-0003：阶段 1 技术栈与模块化全平台骨架 / Stage 1 tech stack and modular multi-platform foundation

- 状态 / Status: Accepted
- 日期 / Date: 2026-12-01（2026-12-02 批准并完成模块化细化 / Accepted & refined）
- 决策者 / Deciders: Alex Chen

## 背景 / Context

Lantern 当前只有单文件可点击原型（[`prototype/index.html`](../../prototype/index.html)），没有网络抓取与持久化能力。在进入阶段 1 正式开发前，需要确定一套既能快速交付桌面优先 Web 版，又能向未来移动端、桌面端与浏览器插件平滑演进的技术栈，并在 Chrome、Firefox 与 Safari 三大浏览器保持一致可用，同时通过严格模块分层避免后续演进耦合成大泥球。

根据仓库规则，主题系统仍为未决事项，本 ADR 不对主题系统做任何选型或规格设计。

Lantern currently ships only a single-file clickable prototype ([`prototype/index.html`](../../prototype/index.html)) with no live fetching or persistence. Before Stage 1 implementation starts, we need a cleanly separated, modular stack that ships the desktop-first Web app quickly while scaling to future mobile, desktop, and browser extension targets across Chrome, Firefox, and Safari.

Per repository rules, the theme system remains undecided and is explicitly out of scope for this ADR.

## 决策 / Decision

阶段 1 采用如下 4 共享包 + 2 独立 Worker 的严格分层架构与技术栈：

### 1. 共享包层 / Shared Packages (`packages/`)

1. **`packages/protocol`（零运行时依赖）**：仅放纯 TypeScript 领域类型与端口接口（`Feed`、`Article`、`Group`、`StorageAdapter`、`SyncAdapter`、`FeedFetcher` 与代理 API 契约）。
2. **`packages/feed-engine`（纯函数无状态）**：只依赖 `protocol`。封装 `TextDecoder` 中文字符集解码（GBK/GB18030/UTF-8）、`feedsmith` 订阅解析（RSS/Atom/RDF/JSON Feed）、`rsshub://` 协议解析、OPML 解析与 `SHA256(feedID + guid)` 去重（缺 `guid` 时回退到链接），借鉴 [`research/NOTES.md`](../../research/NOTES.md) 中的 Fluent Reader、Miniflux 与 NetNewsWire 案例。
3. **`packages/storage-dexie`（阶段 1 存储驱动）**：只依赖 `protocol`。基于 Dexie.js v4（IndexedDB）实现 `StorageAdapter`，保证 Chrome、Firefox、Safari 与浏览器插件零 WASM/OPFS 兼容坑；未来桌面端与移动端在同级新增 `packages/storage-sqlite` 即可无缝替换。
4. **`packages/app-state`（跨端无头状态层）**：只依赖 `protocol` 与 `feed-engine`。承载全部 React 状态、Hooks 与阅读用例（时间线、选中、已读/星标、OPML 导入、刷新编排），严禁引入任何 DOM 或 CSS，供 Web、插件、桌面与移动端复用。

### 2. 独立应用与部署层 / Independent Deployables (`apps/`)

5. **`apps/web`（独立 Cloudflare Workers Static Assets）**：React 19 + TypeScript + Vite。纯视觉展示壳与组合根：组件只收 props 与回调，采用 Tailwind CSS v4 + shadcn/ui（由官方 CLI 按需引入至源码）作为基础无障碍组件底座，顶部与悬浮控件按需叠加 Glisse 液态玻璃，样式统一绑定 [`DESIGN.md`](../../DESIGN.md) 的 `--lantern-*` 中国色语义变量；文章正文经 DOMPurify 清洗渲染；仅在入口装配 `storage-dexie` 与 `WorkerProxyFetcher`（测试与离线演示可换 `MockFetcher`）。不含任何服务端密钥与代理逻辑。
6. **`apps/proxy`（独立 Hono Cloudflare Worker）**：纯无头 `/api/*` 薄代理服务，通过统一令牌认证与 CORS 策略平等服务 Web、未来浏览器插件、桌面端与移动端。内部拆为独立可单测的 Hono 中间件模块（恒定时间令牌鉴权、SSRF 内网拦截、限流、条件 GET `If-None-Match` / `If-Modified-Since` / `304` 转发与边缘缓存、仅面向 `rsshub.botgrove.me` 的服务端 `ACCESS_KEY` 密钥注入）。

### 3. 边界守护、同步路线、测试与协作 / Guardrails, Sync Tiers, Testing & Workflow

7. **编译器强制单向依赖**：使用 pnpm workspace 依赖声明加 TypeScript Project References（`composite: true`）硬卡死依赖方向（`apps/* -> packages/app-state | storage-dexie -> packages/feed-engine -> packages/protocol`），跨层乱引用直接编译报错。
8. **全平台零服务器默认模式与三档可选同步**：普通用户无需自建服务器即可开箱使用。桌面端、移动端与浏览器插件默认采用本机直抓（`DirectFetcher`）与纯本地存储；Web 端经由 `apps/proxy`（或未来搭配浏览器插件）抓取。基于 `SyncAdapter` 端口规划三档可选同步路线：第 1 档纯本地默认（零账号零服务器，支持 OPML 导入导出）；第 2 档个人云同步（如 iCloud / WebDAV，面向跨设备普通用户，无需自建服务器）；第 3 档自托管同步后端（如 Miniflux / FreshRSS，面向需要 24 小时后台抓取的进阶用户）。
9. **测试栈**：Vitest（各共享包与 Hono 中间件单元测试）加 Playwright（端到端交互与对比度校验，延续 [`prototype/verify.js`](../../prototype/verify.js)）。
10. **协作与配套 Skill 分工**：OpenSpec 管功能规格与变更，`architect` 访谈结果写入 `docs/adr/`（不另建 `docs/specs/`）。已确认配套 Skill：Cloudflare 官方插件 Skill（`frameworks-on-cloudflare`、`workers-best-practices`、`workers-development`、`wrangler`）、`hono`（`honojs/skills@hono`）、`vitest`（`antfu/skills@vitest`）、`webapp-testing`、`web-design-guidelines`、`modern-web-guidance`、`using-superpowers`。

For Stage 1 we adopt a strict 4-package + 2-Worker modular architecture:

1. **`packages/protocol`** (zero runtime deps): pure TypeScript domain types and port interfaces (`StorageAdapter`, `SyncAdapter`, `FeedFetcher`, Proxy API contract).
2. **`packages/feed-engine`** (depends only on `protocol`): pure stateless `TextDecoder` charset handling, `feedsmith` RSS/Atom/RDF/JSON Feed parsing, `rsshub://` resolution, OPML parsing, and `SHA256(feedID + guid)` dedupe.
3. **`packages/storage-dexie`** (depends only on `protocol`): Stage 1 IndexedDB implementation of `StorageAdapter` via Dexie.js v4 for Chrome, Firefox, Safari, and extension compatibility; future desktop/mobile shells add `packages/storage-sqlite` beside it.
4. **`packages/app-state`** (depends only on `protocol` + `feed-engine`): headless cross-platform React hooks and reading use-cases with zero DOM or CSS imports.
5. **`apps/web`** (dedicated Cloudflare Workers Static Assets): React 19 + TypeScript + Vite pure visual shell built on Tailwind CSS v4 + shadcn/ui (added via official CLI, bound to `--lantern-*` tokens in [`DESIGN.md`](../../DESIGN.md)) with Glisse Liquid Glass on floating/toolbar controls, client-side DOMPurify, and a composition root wiring `storage-dexie` + `WorkerProxyFetcher` (or `MockFetcher` for zero-network tests).
6. **`apps/proxy`** (dedicated standalone Hono Cloudflare Worker): pure headless `/api/*` thin proxy serving Web, Extension, Desktop, and Mobile identically via modular Hono middlewares (auth token, SSRF guard, rate limit, CORS, conditional GET / 304, server-side RSSHub `ACCESS_KEY` injection).
7. **Compiler-enforced boundaries**: pnpm workspaces + TypeScript Project References (`composite: true`) enforce the one-way dependency DAG at build time.
8. **Zero-server default & three-tier optional sync**: Regular users never need to self-host. Desktop, mobile, and browser extensions default to local-first direct fetching (`DirectFetcher`) and local storage; Web uses `apps/proxy` (or an optional companion extension). Behind `SyncAdapter`, sync evolves in three optional tiers: Tier 1 local-only default (zero account/server + OPML); Tier 2 personal cloud sync (e.g. iCloud / WebDAV, zero self-hosting across mobile & desktop); Tier 3 self-hosted backends (e.g. Miniflux / FreshRSS) for 24/7 background fetching.
9. **Testing & workflow**: Vitest + Playwright; OpenSpec owns feature specs/changes and `architect` writes ADRs in `docs/adr/`.

## 架构图 / Architecture Diagrams (C4)

以下按 C4 模型展示系统边界、4 共享包单向依赖与 2 独立 Worker 部署；虚线表示阶段 2 或未来多端扩展。

The diagrams below follow the C4 model; dashed lines mark optional Stage 2 and future multi-platform extensions.

### C4 Level 1：系统上下文 / System Context

```mermaid
flowchart TB
  user["👤 Reader / 读者<br/>[Person]<br/>Desktop Web, later Extension / Desktop / Mobile"]
  lantern["🏮 Lantern<br/>[Software System]<br/>Modular local-first frosted-glass RSS reader"]
  rsshub["📡 Self-hosted RSSHub<br/>[External System]<br/>rsshub.botgrove.me on Dokploy"]
  feeds["🌐 External RSS / Atom / JSON Feeds<br/>[External System]<br/>Third-party websites & blogs"]
  miniflux["🔄 Miniflux<br/>[External System - Stage 2]<br/>Optional self-hosted sync backend"]

  user -->|"Reads, stars, imports OPML<br/>[HTTPS]"| lantern
  lantern -->|"Fetches rsshub:// routes<br/>[HTTPS + Server ACCESS_KEY]"| rsshub
  lantern -->|"Conditional GET (ETag / 304)<br/>[HTTPS]"| feeds
  lantern -.->|"Optional Stage 2 sync<br/>[Miniflux /v1 API]"| miniflux

  classDef person fill:#08427b,stroke:#052e56,color:#ffffff
  classDef system fill:#1168bd,stroke:#0b4884,color:#ffffff
  classDef external fill:#6b7280,stroke:#4b5563,color:#ffffff
  class user person
  class lantern system
  class rsshub,feeds,miniflux external
```

### C4 Level 2：模块化容器架构 / Modular Container Diagram

```mermaid
flowchart LR
  user["👤 Reader<br/>[Person]<br/>Chrome / Firefox / Safari"]

  subgraph worker_web["Cloudflare Worker 1: apps/web"]
    web_edge["📁 Workers Static Assets<br/>[Static SPA Hosting]<br/>Zero server secrets"]
  end

  subgraph client["Browser Runtime / 浏览器端"]
    ui["🖥️ Web Visual Shell (apps/web)<br/>[React 19 + Vite + CSS Modules]<br/>Lucid CSS tokens, DOMPurify,<br/>Composition Root"]
    state["🧠 packages/app-state<br/>[Headless React Hooks]<br/>Zero DOM/CSS, cross-platform"]
    engine["⚙️ packages/feed-engine<br/>[Pure TypeScript]<br/>TextDecoder, feedsmith, OPML,<br/>rsshub://, SHA256 dedupe"]
    proto["📐 packages/protocol<br/>[Zero-Dep Contracts]<br/>Types, StorageAdapter,<br/>SyncAdapter, FeedFetcher"]
    dexie[("💾 packages/storage-dexie<br/>[Dexie.js v4 / IndexedDB]<br/>Implements StorageAdapter")]
  end

  subgraph worker_proxy["Cloudflare Worker 2: apps/proxy"]
    proxy["⚡ Standalone Hono Proxy<br/>[Hono on Cloudflare Workers]<br/>Auth, SSRF guard, rate limit, CORS,<br/>304 cache, ACCESS_KEY secret"]
  end

  future["📱 Future Clients<br/>[Extension / Tauri / Mobile]<br/>Reuses protocol + feed-engine + app-state<br/>+ storage-sqlite"]
  rsshub["📡 RSSHub<br/>[rsshub.botgrove.me]"]
  feeds["🌐 External Feeds<br/>[RSS / Atom / JSON]"]
  miniflux["🔄 Miniflux<br/>[Stage 2 Optional]"]

  user -->|"HTTPS"| web_edge
  web_edge -->|"Delivers SPA"| ui
  ui -->|"Hooks & actions"| state
  state -->|"Uses pure parsers"| engine
  state -->|"Calls ports"| proto
  dexie -->|"Implements StorageAdapter"| proto
  engine -->|"Uses contracts"| proto
  ui -->|"WorkerProxyFetcher<br/>[HTTPS + Bearer + CORS]"| proxy
  future -.->|"Same /api/* contract<br/>[HTTPS + Bearer]"| proxy
  proxy -->|"Injects ACCESS_KEY"| rsshub
  proxy -->|"If-None-Match / 304"| feeds
  state -.->|"SyncAdapter (Stage 2)"| miniflux

  classDef person fill:#08427b,stroke:#052e56,color:#ffffff
  classDef container fill:#438dd5,stroke:#2e6295,color:#ffffff
  classDef db fill:#2b6cb0,stroke:#1a4971,color:#ffffff
  classDef external fill:#6b7280,stroke:#4b5563,color:#ffffff
  class user person
  class web_edge,ui,state,engine,proto,proxy container
  class dexie db
  class future,rsshub,feeds,miniflux external
```

## 后果 / Consequences

- 好处 / Positive:
  - 4 个共享包各司其职且由 TypeScript Project References 强制单向依赖，未来接插件、桌面端和移动端可直接复用 `protocol`、`feed-engine` 与 `app-state`，零 UI 重写。
  - `apps/web` 与 `apps/proxy` 拆为两个独立 Worker，前端完全不含密钥，代理平等服务全平台，发布节奏与故障半径彻底隔离。
  - `FeedFetcher` 与 `StorageAdapter` 端口让测试与离线演示可注入 `MockFetcher` 与内存存储，延续原型零网络可测性。
  - 4 single-purpose packages with compiler-enforced TypeScript Project References prevent boundary drift and maximize cross-platform reuse.
  - Splitting `apps/web` and `apps/proxy` into two Workers isolates secrets, blast radius, and deploy lifecycles while treating all client platforms equally.
  - `FeedFetcher` and `StorageAdapter` ports enable zero-network mock testing.
- 代价 / Negative:
  - 独立双 Worker 使 Web 端调用代理需要配置显式 CORS 与两套部署流水线。
  - 4 个共享包加 Project References 带来略高的初期 Monorepo 脚手架配置量。
  - Safari 7 天未访问存储回收对 IndexedDB 与 OPFS 同样存在，需依赖 PWA 安装或阶段 2 同步后端（如 Miniflux）兜底。
  - Two Workers introduce explicit CORS config for Web and two deploy targets.
  - Slightly more upfront pnpm + TypeScript Project References setup.
  - Safari 7-day ITP eviction still requires PWA install or Stage 2 sync for long-term durability.
- 后续 / Follow-up:
  - 在 `apps/proxy` 初始化时按 Cloudflare 最佳实践开启 `observability.enabled` 与 `observability.traces.enabled`，使用 `wrangler types` 生成绑定类型，并用 Web Crypto 恒定时间比对校验访问令牌。
  - 合并 PR #3（OpenSpec）后，再起草第一条阶段 1 功能规格；获批前不写功能代码。
  - Enable `observability.enabled` + `observability.traces.enabled`, `wrangler types`, and constant-time Web Crypto token checks when scaffolding `apps/proxy`.
  - After PR #3 (OpenSpec) merges, propose the first Stage 1 feature spec before writing any feature code.

## 考虑过的方案 / Alternatives considered

| 方案 / Option | 为何未选 / Why not |
| --- | --- |
| 单 `packages/core` 大包 / Single monolithic `packages/core` | 容易把存储驱动、状态逻辑与纯解析混在一起，不利于多端拆分。 / Risks mixing storage drivers, state, and pure parsing over time. |
| 单 Worker 同时托管静态与代理 / Single combined Worker | 前端发布与代理安全边界耦合；拆成双 Worker 让代理平等服务全平台。 / Couples frontend deploys with proxy security boundary; two Workers treat all clients equally. |
| 阶段 1 直接上 `wa-sqlite` + OPFS / `wa-sqlite` + OPFS in Stage 1 | 必须封装 Web Worker RPC，且 Firefox 多标签锁与 Safari 17 以下 / 插件沙箱存在额外兼容成本。 / Requires Web Worker RPC and extra `opfs-sahpool` / extension CSP workarounds. |
| Tailwind CSS v4 作为基础样式 / Tailwind CSS v4 | 需重写原型已校验的 Lucid 毛玻璃变量并增加未来主题系统隔离成本。 / Requires rewriting verified Lucid glass CSS tokens and adds friction for future themes. |

## 参考资料 / References

- Cloudflare Workers Static Assets & Vite plugin: [React on Cloudflare Workers](https://developers.cloudflare.com/workers/framework-guides/web-apps/react/) · [Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/)
- Cloudflare Workers best practices: [Workers Best Practices](https://developers.cloudflare.com/workers/best-practices/workers-best-practices/)
- Hono on Cloudflare Workers: [Hono Getting Started](https://hono.dev/docs/getting-started/cloudflare-workers)
- Dexie.js v4 TypeScript guide: [Dexie.js Documentation](https://dexie.org/docs/Typescript)
- Feedsmith universal TypeScript feed parser: [Feedsmith](https://feedsmith.dev/)
- Repo primary research: [`research/NOTES.md`](../../research/NOTES.md) · [`research/rss-reader-mechanisms.md`](../../research/rss-reader-mechanisms.md) · [`prototype/NOTES.md`](../../prototype/NOTES.md)

## 关联 / Links

- 规格 / Spec: 待定（待 OpenSpec PR #3 合并后起草第一条阶段 1 规格） / Pending (first Stage 1 spec after OpenSpec PR #3)
- 取代 / Supersedes: 无 / None
- 被取代 / Superseded by: 无 / None
