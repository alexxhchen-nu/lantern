# Design: Stage 1 Live Feed Sync（真实 RSS / `rsshub://` 抓源与 Dexie 持久化）

## Context

当前各工作区模块已就位基础骨架（参见 `proposal.md` 与 [ADR-0003](../../../docs/adr/0003-stage1-tech-stack.md)）：
- `packages/protocol` 已定义 `Feed`、`Article`、`StorageAdapter` 与 `FeedFetcher`，但缺少删除方法与刷新状态类型。
- `packages/feed-engine` 仅有 `resolveFeedUrl` 与 `getFeedDedupeSource`。
- `packages/storage-dexie` 已建好 `LanternDexieDatabase`（`groups`、`feeds`、`articles`、`snippets`）与 `createMemoryStorageAdapter`，但 `upsertArticles` 会直接 `bulkPut` 覆盖已读/星标。
- `packages/app-state` 的 `useLanternWorkspace` 尚未绑定 `LanternPorts`，处于纯内存运行。
- `apps/proxy` 已有 `auth` 与 `cors` 中间件及 `/api/health`、`/api/protected/ping`，尚无 `/api/fetch`。
- `apps/web/src/bootstrap.ts` 使用返回静态 304 的 `createMockFetcher()`，且 `App.tsx` 使用正则 `stripDangerousHtml` 清洗正文。

本设计严格遵守 [ADR-0003](../../../docs/adr/0003-stage1-tech-stack.md) 的单向依赖边界、`CODING_STANDARDS.md`（无密钥入库、Tailwind v4 `@theme inline`、禁用 `transition-all`、动效降级）及 `DESIGN.md`（纯白棉纸无框克制体验）。

## Goals / Non-Goals

**Goals:**
- 打通 `apps/web -> apps/proxy -> 上游 RSS/RSSHub` 抓源、`packages/feed-engine` 纯解析去重、`packages/storage-dexie` 本地持久化与水合全链路。
- 保证 `packages/protocol` 零运行时依赖、`packages/feed-engine` 零 DOM/Node 依赖、`packages/app-state` 零 DOM/CSS 依赖。
- 全链路可通过注入 `fetch`、`FeedFetcher` 与 `createMemoryStorageAdapter` 在 Vitest 零网络下完整验证 OpenSpec 场景。

**Non-Goals:**
- 不实现阶段 2 跨设备云同步（iCloud/WebDAV/Miniflux）与多端原生抓取（`DirectFetcher`）。
- 不引入 Service Worker 后台定时轮询或服务端数据库。

## Decisions

### 1. 纯函数订阅解析与确定性去重（`packages/feed-engine`）
- **选用 `feedsmith` 统一解析 RSS 2.0 / Atom / RDF / JSON Feed**：`feedsmith` 为零平台耦合的纯 TypeScript 通用解析器，体量轻且支持多格式（已在 [ADR-0003](../../../docs/adr/0003-stage1-tech-stack.md) 选定）；相比分别手写 RSS/Atom/JSON 多套正则或依赖 Node 专属 XML 库（如 `fast-xml-parser` 需额外适配多格式语义），维护成本更低。
- **字符集探测与 `TextDecoder` 解码**：先以 ASCII/Latin-1 扫描前 1024 字节中的 XML `<?xml ... encoding="..."?>`（若 HTTP `Content-Type` 已带 `charset=` 则优先采信），再以 `new TextDecoder(label, { fatal: false })` 解码，未知标签在 `try/catch` 中安全回退 `"utf-8"`。
- **基于 Web Crypto 的异步去重 ID**：`computeArticleId(feedId, guidOrLink)` 使用全局标准 `crypto.subtle.digest("SHA-256", ...)` 生成 64 位小写 hex 字符串，浏览器、Node 22+ 与 Cloudflare Workers 原生一致可用，无需额外引入第三方哈希包。
- **结构化 OPML 解析下沉至 `feed-engine`**：将 `parseOpml` 写入 `packages/feed-engine`（保持 `rsshub://` 原样不提前展开），`packages/app-state` 的 `parseSubscriptionsInput` 复用之以消除重复正则。

### 2. 安全薄代理与零网络可测性（`apps/proxy`）
- **模块化路由与依赖注入**：拆分为 `src/middleware/ssrf.ts`、`src/middleware/rate-limit.ts` 与 `src/routes/fetch.ts`。`createProxyApp(options?: { fetchFn?: typeof fetch })` 允许测试注入模拟 `fetchFn`，在 Vitest 中零网络精确验证 SSRF 拦截、302 跳转至内网拦截、304 透传与 `RSSHUB_ACCESS_KEY` 仅对受信任 RSSHub 注入。
- **SSRF 防护与手动重定向**：调用 `fetch(..., { redirect: "manual" })`，每一跳（最多 5 跳）均解析 `URL` 并校验协议（仅 `http:`/`https:`）与主机名/IP 字面量（IPv4 回环/私有/链路本地/0.0.0.0、IPv6 `::1`/`fc00::/7`/`fe80::/10`/`::ffff:` 映射 IPv4、`.local`/`.internal` 后缀）。读取响应体时流式累计字节并在超过 `5 * 1024 * 1024`（5 MiB）时立即中止返回 `413`（或 `502`），设置 15 秒 `AbortSignal.timeout`。
- **RSSHub 主机与密钥隔离**：环境变量 `RSSHUB_TRUSTED_HOST` 默认 `"rsshub.botgrove.me"`（可配置覆盖）；仅当最终出站请求主机名（含重定向后，但绝不允许跨域重定向泄露）严格等于受信任主机且存在 `RSSHUB_ACCESS_KEY` 时在服务端注入 `key` 参数，绝不将密钥写入任何响应或错误消息。
- **单实例滑动窗口限流**：在 `rate-limit.ts` 维护基于客户端标识（Bearer 令牌摘要或 `CF-Connecting-IP`/`x-forwarded-for`）的内存计数器（如每分钟 60 次 `/api/fetch` 请求），超限返回 `429` + `Retry-After`。
- *备选方案*：使用 Durable Objects 做全局分布式限流 -> 阶段 1 属于个人/小团队轻量代理，增加 DO 绑定会放大部署复杂度，暂留阶段 2 扩展。

### 3. 无损存储持久化与启动水合（`packages/protocol`、`packages/storage-dexie`、`packages/app-state`）
- **扩展 `StorageAdapter`**：新增 `deleteFeed(feedId: string): Promise<void>`（事务级联删除所属文章）与 `deleteSnippet(snippetId: string): Promise<void>`。
- **无损 `upsertArticles`**：在 Dexie `transaction("rw", db.articles, ...)` 中先通过 `db.articles.bulkGet(ids)` 读取既有记录，保留已存在条目的 `isRead` 与 `isStarred` 后再 `bulkPut`；`createMemoryStorageAdapter` 采用完全一致的合并语义。
- **`useLanternWorkspace` 兼容可选 `ports`**：支持在初始化参数传入 `ports?: LanternPorts`（同时提供读取 `LanternPortsContext` 的挂载方式），使现有 23 项未传 `ports` 的单测继续零改动通过，而生产端注入真实 `ports` 后开启异步水合与写穿持久化。
- **水合防闪烁**：`useLanternWorkspace` 暴露 `isHydrated: boolean`（无 `ports` 时同步为 `true`，有 `ports` 时在首个 `load` 完成后置为 `true`）；`App.tsx` 在 `isHydrated === false` 时渲染安静的纯白棉纸过渡态，避免有本地数据时闪现 `WelcomeGallery`。
- **并发受限的多源刷新**：`refreshAllFeeds` 使用固定池大小 4 并发执行单源刷新，`Promise.allSettled` 风格隔离单源错误，向界面暴露 `feedSyncStatus: Record<string, { status: "idle" | "syncing" | "error"; error?: string }>` 与 `isRefreshing: boolean`。

### 4. Web 端清洗、代理客户端与克制交互（`apps/web`）
- **正文 HTML 安全清洗**：新增 `apps/web/src/lib/sanitize.ts` 封装 `dompurify`（严格允许安全排版标签与属性，禁止 `style`/事件属性/`javascript:` URI，Hook 为外链 `<a>` 注入 `target="_blank" rel="noopener noreferrer"`），替换 `App.tsx` 的正则 `stripDangerousHtml`。
- **`WorkerProxyFetcher` 与零密钥存储**：新增 `apps/web/src/lib/proxy-fetcher.ts`，优先读取本机 `localStorage`（用户在 `ReadingControlsDrawer` 的「同步与代理设置」区块配置并可随时清除）或 `import.meta.env.VITE_PROXY_URL` / `VITE_RSSHUB_INSTANCE`（绝不在仓库内提交任何 `VITE_PROXY_TOKEN`）。当代理地址或令牌未配置时返回明确的可恢复提示错误。
- **组合根切换**：`bootstrap.ts` 默认在未显式指定 `useMemoryStore` 且存在有效代理配置（或运行时切换）时使用 `WorkerProxyFetcher`，测试与无代理离线环境保留 `MockFetcher` 确保开箱可测。
- **克制 UI 入口**：在侧栏底部状态行、底部悬浮胶囊/命令面板与全局快捷键 `r`（焦点不在输入框时）提供刷新入口；单源错误仅在侧栏对应源旁或抽屉顶部以极轻提示呈现，遵循无框与 `CODING_STANDARDS.md` 交互动效规范。

## Risks / Trade-offs

- **Cloudflare Workers 单实例限流非全局强一致** → 阶段 1 定位个人自托管薄代理，单实例滑动窗口已能防止前端死循环刷爆上游；后续可无痛替换为 Cloudflare Rate Limiting binding 或 Durable Object。
- **浏览器 CORS 头限制**：`apps/proxy/src/middleware/cors.ts` 需在 `exposeHeaders` 中暴露 `ETag` 与 `Last-Modified`、`Content-Type`（浏览器默认仅暴露简单响应头），否则前端 JS 读不到条件缓存头 → 实施时同步在 `cors.ts` 配置 `exposeHeaders: ["ETag", "Last-Modified", "Content-Type"]` 并用测试覆盖。
- **RSSHub 实例切换后既有文章去重**：`feedId` 与 `rawUrl` 保持 `rsshub://` 协议绑定，不随 `rsshubInstance` 变更而改变，确保切换镜像实例后文章不重复。
- **Safari 7 天 ITP 清理 IndexedDB**：属浏览器策略限制，已在 [ADR-0003](../../../docs/adr/0003-stage1-tech-stack.md) 记录，将由阶段 2 可选云同步或 PWA 安装兜底。
