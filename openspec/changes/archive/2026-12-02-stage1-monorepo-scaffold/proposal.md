# Proposal

## Why

Lantern 目前只有单文件本地原型（[`prototype/index.html`](../../../prototype/index.html)），尚无生产代码骨架。架构决策（[ADR-0003](../../../docs/adr/0003-stage1-tech-stack.md)）、主题与设计系统（[ADR-0004](../../../docs/adr/0004-theme-and-design-system.md)、[`DESIGN.md`](../../../DESIGN.md)）及产品定位（[`PRODUCT.md`](../../../PRODUCT.md)）均已定案，现在需要搭建可编译、可测试、边界受编译器强制守护的阶段 1 最小端到端骨架，作为后续抓取引擎、OPML 与阅读流变更的稳固底座。

Lantern currently has only a single-file prototype ([`prototype/index.html`](../../../prototype/index.html)). With architecture ([ADR-0003](../../../docs/adr/0003-stage1-tech-stack.md)), theme/design ([ADR-0004](../../../docs/adr/0004-theme-and-design-system.md), [`DESIGN.md`](../../../DESIGN.md)), and product truth ([`PRODUCT.md`](../../../PRODUCT.md)) now accepted, we need the minimal, testable, compiler-enforced Stage 1 monorepo scaffold before implementing feed fetching and reading features.

## What Changes

- 初始化根级 pnpm workspace（`pnpm-workspace.yaml`、`package.json`、`tsconfig.base.json`）与 TypeScript Project References（`composite: true`）单向依赖守护。
- 创建 4 个单职责共享包：
  - `packages/protocol`：零运行时依赖，定义领域实体（`Feed`、`Article`、`Group`）与端口接口（`StorageAdapter`、`SyncAdapter`、`FeedFetcher`）。
  - `packages/feed-engine`：仅依赖 `protocol`，导出纯函数模块骨架与 Vitest 冒烟测试。
  - `packages/storage-dexie`：仅依赖 `protocol`，实现基于 Dexie.js v4 的 `StorageAdapter` 基础骨架。
  - `packages/app-state`：仅依赖 `protocol` 与 `feed-engine`，提供零 DOM/CSS 的跨端 React 状态 Provider 与基础 Hooks。
- 创建 2 个独立 Cloudflare Worker 应用：
  - `apps/web`：React 19 + TypeScript + Vite + Tailwind CSS v4 + `shadcn/ui`（通过官方 CLI 初始化）+ `glisse` 液态玻璃组件，注入 [`DESIGN.md`](../../../DESIGN.md) 的象牙白 `#fffef8` 令牌、`--lantern-*` 到 shadcn/`--lg-*` 的映射、`data-lantern-region` 稳定区块钩子与 `?safe_mode=1` 安全模式兜底，配置 Cloudflare Workers Static Assets。
  - `apps/proxy`：独立无头 Hono Cloudflare Worker，包含 `/api/health` 健康检查、Web Crypto 恒定时间 Bearer 鉴权中间件骨架、CORS 配置与 Workers `observability.enabled` + `traces.enabled` 配置。
- 保留现有 `prototype/`、`research/`、`design/` 目录原样不动。

- Initialize root pnpm workspace + TypeScript Project References (`composite: true`) enforcing one-way dependencies.
- Scaffold 4 shared packages (`protocol`, `feed-engine`, `storage-dexie`, `app-state`) and 2 independent Cloudflare Workers (`apps/web` with React 19 + Vite + Tailwind v4 + `shadcn/ui` + `glisse` + `DESIGN.md` tokens; `apps/proxy` standalone Hono Worker with `/api/health`, constant-time auth middleware scaffold, CORS, and observability).
- Leave `prototype/`, `research/`, and `design/` untouched.

## Capabilities

### New Capabilities

- `workspace-architecture`: Monorepo 4 共享包 + 2 独立应用的目录拓扑、Vitest 测试入口与 TypeScript Project References 单向依赖编译守卫 / Four-package + two-Worker monorepo topology, Vitest runner, and compiler-enforced one-way TypeScript Project References.
- `web-shell-foundation`: `apps/web` 视觉壳底座（Tailwind CSS v4 + `shadcn/ui` + `glisse`）、`--lantern-*` 中国色令牌、稳定 `data-lantern-region` 区块属性与 `?safe_mode=1` 安全模式 / `apps/web` visual shell foundation with `shadcn/ui` + `glisse`, `--lantern-*` tokens, stable `data-lantern-region` hooks, and `?safe_mode=1` recovery.
- `proxy-service-foundation`: `apps/proxy` 独立 Hono Cloudflare Worker 的健康检查、恒定时间令牌鉴权中间件、CORS 与可观测性配置 / Standalone Hono Cloudflare Worker health endpoint, constant-time Bearer auth middleware, CORS, and Workers observability configuration.

### Modified Capabilities

<!-- None: main specs are currently empty. -->

## Impact

- 新增根目录工程配置（`pnpm-workspace.yaml`、`package.json`、`tsconfig.base.json`、`tsconfig.json`、`.gitignore` 补充 `node_modules`/`dist`/`.wrangler`）。
- 新增 `packages/*` 与 `apps/*` 骨架目录及对应 Vitest 单测。
- 不修改现有 `prototype/` 静态原型、不部署到线上 Cloudflare、不包含真实密钥。
