# Design

## Context

详见 `proposal.md` 的 Why 与 What Changes。本设计严格落地 [ADR-0003](../../../docs/adr/0003-stage1-tech-stack.md)（4 共享包 + 2 独立 Worker + 编译器强制边界）、[ADR-0004](../../../docs/adr/0004-theme-and-design-system.md) 与 [`DESIGN.md`](../../../DESIGN.md)（象牙白 `#fffef8` + DailyArt 平衡 + Tailwind CSS v4 + `shadcn/ui` + `glisse`）。

See `proposal.md` for motivation. This design implements [ADR-0003](../../../docs/adr/0003-stage1-tech-stack.md), [ADR-0004](../../../docs/adr/0004-theme-and-design-system.md), and [`DESIGN.md`](../../../DESIGN.md).

## Goals / Non-Goals

**Goals:**
- 建立根目录 `pnpm-workspace.yaml` 与 `tsconfig.base.json` / `tsconfig.json` Project References（`composite: true`），令单向依赖图在 `tsc -b` 阶段强制生效。
- 落地 4 个最小可测共享包（`protocol`、`feed-engine`、`storage-dexie`、`app-state`）与 2 个独立 Worker（`apps/web`、`apps/proxy`）。
- 在 `apps/web` 通过官方 CLI 初始化 Tailwind CSS v4 + `shadcn/ui` 并集成 `glisse`，将 `--lantern-*` 令牌桥接到 shadcn 语义变量与 `--lg-*`，实现 `?safe_mode=1` 兜底与 `MockFetcher` 组合根。
- 在 `apps/proxy` 用 Hono 建立模块化中间件结构（`middleware/auth.ts`、`middleware/cors.ts`、`routes/health.ts`），启用 `observability.enabled` 与 `observability.traces.enabled` 及 `wrangler types`。

**Non-Goals:**
- 本次变更不实现真实外部 RSS 抓取、SSRF 拦截逻辑、OPML 解析或完整文章阅读交互（留给后续独立 OpenSpec 变更）。
- 不部署到线上 Cloudflare，不提交任何 `.env` 或真实密钥。
- 不修改或删除现有 `prototype/`、`research/`、`design/`。

## Decisions

1. **目录拓扑与依赖方向（DAG）**：
   - `packages/protocol` → 无依赖（`lib: ["ES2023"]`，不含 DOM）。
   - `packages/feed-engine` → 仅依赖 `@lantern/protocol`。
   - `packages/storage-dexie` → 仅依赖 `@lantern/protocol` 与 `dexie`。
   - `packages/app-state` → 仅依赖 `@lantern/protocol`、`@lantern/feed-engine` 与 `react`（`peerDependencies`），`tsconfig.json` 不含 `DOM` 以从编译期杜绝误用浏览器 API。
   - `apps/web` → 消费 `@lantern/protocol`、`@lantern/app-state`、`@lantern/storage-dexie`，仅在 `src/bootstrap.ts` 组合根装配具体适配器。
   - `apps/proxy` → 独立 Hono Worker，仅依赖 `hono`（按需引用 `@lantern/protocol` 契约类型），不共享 `apps/web` 代码。
   - 备选方案：单 `packages/core` 或单 Worker 合并托管 → 已在 ADR-0003 经 `/grill-me` 否决。

2. **令牌桥接策略（`apps/web`）**：
   - `src/styles/tokens.css` 定义三层令牌（中国色原始值 → `--lantern-*` 语义值 → shadcn `--background`/`--foreground`/`--primary`/`--border` 与 Glisse `--lg-fill` 映射）。
   - 用户自定义 CSS 片段注入逻辑由单一受控 `SnippetHost` 组件管理：检测到 `new URLSearchParams(location.search).get("safe_mode") === "1"` 时直接跳过 `<style>` 注入并渲染安全模式提示条。

3. **恒定时间令牌鉴权（`apps/proxy`）**：
   - 按 `workers-best-practices` 规范，使用 `TextEncoder` + `crypto.subtle.digest("SHA-256", ...)` 与固定长度 XOR 循环（或 `crypto.subtle.timingSafeEqual` when available in workerd）比对 Bearer token，避免普通 `===` 带来的时序侧信道。
   - 使用 `wrangler.jsonc` 配置 `compatibility_date` 为当前日期，同时设置 `observability: { enabled: true, traces: { enabled: true } }`。

## Risks / Trade-offs

- [Glisse 与 Tailwind CSS v4 样式优先级冲突] → 按 `glisse` 技能规范，将 `glisse` 样式先于应用样式加载，仅通过 `--lg-*` 变量换肤而不强行覆盖其内部类名。
- [TypeScript Project References 初期配置略繁琐] → 统一抽离 `tsconfig.base.json`，各包仅声明自己的 `references` 与 `outDir`，由根脚本 `pnpm typecheck` 一键运行 `tsc -b`。
- [本地 `apps/proxy` 鉴权测试依赖环境变量] → 在 Vitest 中通过 Hono `app.request(req, mockEnv)` 直接注入测试 `Env`，零网络且无需真实密钥。
