# Tasks: Stage 1 Live Feed Sync（真实 RSS / `rsshub://` 抓源与 Dexie 持久化）

## 1. 协议与纯解析引擎 / Protocol & Feed Engine

- [x] 1.1 在 `packages/protocol` 补齐 `StorageAdapter` 的 `deleteFeed`（级联清理）与 `deleteSnippet` 接口、新增 `FeedSyncStatus` 与代理错误载荷类型，并运行 `pnpm --filter @lantern/protocol typecheck` 与 `pnpm --filter @lantern/protocol test` 验证零运行时依赖与类型通过。
- [x] 1.2 在 `packages/feed-engine` 引入 `feedsmith` 依赖，实现 `decodeFeedBytes`（UTF-8 / GBK / GB18030 解码与未知编码 UTF-8 回退）、`parseFeedBytes`（RSS 2.0 / Atom / RDF / JSON Feed 标准化解析与畸形 XML 结构化错误）与 `computeArticleId`（Web Crypto `SHA256(feedId + guidOrLink)`），并编写对应 OpenSpec 场景的 Vitest 测试验证全部通过。
- [x] 1.3 在 `packages/feed-engine` 实现纯函数 `parseOpml`（支持分组与 URL 去重、保持 `rsshub://` 原样不提前展开），令 `packages/app-state` 的 `parseSubscriptionsInput` 复用之，并运行 `pnpm --filter @lantern/feed-engine test` 验证通过。

## 2. 存储层无损合并与删除 / Storage Dexie Lossless Merge

- [x] 2.1 在 `packages/storage-dexie` 的 `createDexieStorageAdapter` 与 `createMemoryStorageAdapter` 实现 `deleteFeed`、`deleteSnippet`，并在 `upsertArticles` 中先读取已有同 `id` 记录以保留用户的 `isRead` 与 `isStarred` 标记；编写 Vitest 场景测试（二次入库保留已读/星标、删除订阅级联删文章）验证 `pnpm --filter @lantern/storage-dexie test` 通过。

## 3. 安全薄代理抓取接口 / Proxy Feed Fetching

- [x] 3.1 在 `apps/proxy/src/middleware/cors.ts` 显式暴露 `ETag`、`Last-Modified`、`Content-Type` 响应头，并新增 `src/middleware/ssrf.ts`（协议校验、回环/内网/链路本地/`.local`/`.internal` 拦截、3xx 逐跳校验最多 5 跳与 5 MiB 上限）及 `src/middleware/rate-limit.ts`（单客户端滑动窗口 429 + `Retry-After`）。
- [x] 3.2 新增 `apps/proxy/src/routes/fetch.ts` 并在 `apps/proxy/src/index.ts` 将 `GET /api/fetch` 接入 Bearer 鉴权中间件与可注入 `fetchFn`，实现条件 GET 透传、`304` 空体透传、以及仅限受信任 RSSHub 主机（默认 `rsshub.botgrove.me`）的 `RSSHUB_ACCESS_KEY` 隔离注入；编写零网络 Vitest 场景测试覆盖 401/400/403（含 302 跳内网）/304/429 与密钥隔离，验证 `pnpm --filter @lantern/proxy test` 全绿。

## 4. 无头状态水合与多源刷新编排 / App-State Hydration & Refresh

- [x] 4.1 在 `packages/app-state` 扩展 `useLanternWorkspace` 支持注入可选 `ports?: LanternPorts`（兼容现有无端口单测），实现启动异步水合（暴露 `isHydrated`）、阅读状态/订阅/样式片段改动写穿持久化，以及并发上限 4 且单源错误隔离的 `refreshFeed` / `refreshAllFeeds`；编写 Vitest 场景测试覆盖重启恢复、200+304+失败源混合刷新与现有单测兼容，验证 `pnpm --filter @lantern/app-state test` 全绿。

## 5. Web 端安全清洗、代理配置与刷新接线 / Web Shell Integration

- [x] 5.1 在 `apps/web` 引入 `dompurify` 与 `@types/dompurify`，新增 `src/lib/sanitize.ts` 替换 `App.tsx` 的正则 `stripDangerousHtml`（剥离脚本、内联事件与 `javascript:` URI 并为外链添加 `target="_blank" rel="noopener noreferrer"`），并编写 Vitest XSS 清洗场景测试验证通过。
- [x] 5.2 新增 `apps/web/src/lib/proxy-fetcher.ts`（`WorkerProxyFetcher`，读取环境变量或本机 `localStorage` 代理配置，绝不提交真实密钥），更新 `bootstrap.ts` 按配置装配 `WorkerProxyFetcher` 同时保留 `MockFetcher` 供测试与离线使用；在 `ReadingControlsDrawer.tsx` 接入本机代理与 RSSHub 实例设置，在侧栏/命令面板/`r` 快捷键接入刷新与克制单源错误提示，并编写 Vitest 场景测试验证 `pnpm --filter @lantern/web test` 全绿。

## 6. 全量集成验证 / Workspace Integration Verification

- [x] 6.1 运行 `pnpm typecheck`、`pnpm test`、`pnpm build` 验证全工作区 0 类型错误、全部单测与生产构建通过，并验证单向依赖边界未被破坏；如有条件则在本机并行起 `apps/proxy`（`wrangler dev`）与 `apps/web` 实测一条真实 RSS 与 `rsshub://` 订阅拉取与刷新持久化。

## Workflow follow-up

- 在 `WORKLOG.md` 文首追加工作日志条目，提交并开 PR 对齐 `main`（不合并）。
- PR 合并后运行 `/openspec-archive-change` 将 `stage1-live-feed-sync` 归档至 `openspec/changes/archive/` 并同步更新主规格 `openspec/specs/`。
