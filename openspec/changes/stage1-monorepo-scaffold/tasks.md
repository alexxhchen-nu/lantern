# Tasks

## 1. Workspace & TypeScript Project References 根目录与编译器边界

- [x] 1.1 创建根目录 `pnpm-workspace.yaml`、`package.json`（含 `typecheck`、`test`、`build` 脚本）、`tsconfig.base.json`、`tsconfig.json` 及 `.gitignore` 规则，执行 `pnpm install` 验证工作区解析成功。
- [x] 1.2 创建 `@lantern/protocol`（零运行时依赖，定义 `Feed`、`Article`、`Group`、`StorageAdapter`、`SyncAdapter`、`FeedFetcher` 契约）及类型冒烟测试，执行 `pnpm --filter @lantern/protocol typecheck` 验证通过。

## 2. Shared Packages 共享包骨架与单测

- [x] 2.1 创建 `@lantern/feed-engine`（仅依赖 `@lantern/protocol`）最小导出与 Vitest 冒烟测试，执行 `pnpm --filter @lantern/feed-engine test` 验证通过。
- [x] 2.2 创建 `@lantern/storage-dexie`（仅依赖 `@lantern/protocol` 与 `dexie`）实现 `StorageAdapter` 骨架与 Vitest 单测，执行 `pnpm --filter @lantern/storage-dexie test` 验证通过。
- [x] 2.3 创建 `@lantern/app-state`（仅依赖 `@lantern/protocol`、`@lantern/feed-engine` 与 `react`，`tsconfig` 不含 DOM）提供无头 Provider/Hook 与 Vitest 单测，执行 `pnpm --filter @lantern/app-state typecheck && pnpm --filter @lantern/app-state test` 验证通过。

## 3. Standalone Proxy Worker (`apps/proxy`) 独立 Hono 薄代理骨架

- [x] 3.1 创建 `apps/proxy`（Hono + `wrangler.jsonc`，开启 `observability.enabled` 与 `observability.traces.enabled`），实现 `GET /api/health`、`middleware/auth.ts`（恒定时间 Bearer 令牌校验）与 `middleware/cors.ts`，并运行 `wrangler types` 生成绑定类型。
- [x] 3.2 编写 `apps/proxy` 的 Vitest 场景测试，覆盖 `GET /api/health` 返回 200 JSON、受保护路由缺/错令牌返回 401、正确令牌放行、以及允许来源 `OPTIONS` CORS 预检，执行 `pnpm --filter @lantern/proxy test` 验证全部通过。

## 4. Web Visual Shell (`apps/web`) 视觉壳底座（shadcn/ui + Glisse + 象牙白令牌）

- [x] 4.1 创建 `apps/web`（React 19 + TypeScript + Vite + Tailwind CSS v4 + `@cloudflare/vite-plugin` Workers Static Assets 配置），通过官方 `npx shadcn@latest init` 初始化 `shadcn/ui` 并安装 `glisse`。
- [x] 4.2 创建 `src/styles/tokens.css` 注入 `DESIGN.md` 的象牙白 `#fffef8` 与 `--lantern-*` 令牌并桥接到 shadcn 语义变量与 `--lg-*`；实现带 `data-lantern-region`（`toolbar`、`sidebar`、`timeline`、`reader`）的三栏视觉壳骨架、`SnippetHost`（支持 `?safe_mode=1` 禁用自定义 CSS）与 `MockFetcher` 组合根。
- [x] 4.3 编写 `apps/web` 的 Vitest/DOM 测试验证四处 `data-lantern-region` 存在、`?safe_mode=1` 跳过用户 CSS 片段注入、以及 `MockFetcher` 零外网渲染，执行 `pnpm --filter @lantern/web test && pnpm --filter @lantern/web build` 验证通过。

## 5. Integration & Boundary Verification 整仓集成与边界验证

- [x] 5.1 在根目录执行 `pnpm typecheck` 与 `pnpm test` 验证全仓 4 包 2 应用编译与单测全部通过，并确认 `prototype/`、`research/`、`design/` 未被改动。
- [x] 5.2 做一次临时跨层非法引用负面验证（例如在 `packages/app-state` 引入 `packages/storage-dexie` 确认 `pnpm typecheck` 失败后立即还原），证明编译器边界守卫有效。

## Workflow follow-up

- 待 Alex 批准本 OpenSpec 变更后，再执行 `openspec-apply-change` 实现上述任务。
- 实现完成后更新 `WORKLOG.md`、提 PR，并在合入后按 `openspec-archive-change` 归档。
