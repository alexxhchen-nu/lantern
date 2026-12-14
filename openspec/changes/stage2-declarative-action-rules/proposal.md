# Proposal: Stage 2A Declarative Action Rules (`stage2-declarative-action-rules`)

## Why

订阅高频信息流（如 GitHub Release、技术日报、社区更新）时，用户常被公告、赞助推广或无关条目淹没。Folo 依赖闭源云端服务器执行 Actions 规则且绑定外发 Webhook 与账号体系；Lantern 需要一套 **100% Local-First、零账号、零 `eval`、可离线预览** 的声明式降噪规则引擎，在文章本地入库瞬间自动完成标记已读、加星或归档，让阅读天幕始终保持安静。

## What Changes

1. **规则协议契约 (`@lantern/protocol`)**：定义 `ActionRule`、`RuleCondition`、`RuleField`（`title` / `summary` / `author` / `url`）、`RuleOperator`（`contains` / `not_contains` / `starts_with` / `regex`）、`RuleMatchMode`（`all` / `any`）与 `RuleActionType`（`mark_read` / `star` / `archive`），及 `StorageAdapter` 的规则 CRUD 接口。
2. **纯函数规则求值与安全正则 (`@lantern/feed-engine`)**：新增无副作用规则匹配与状态合成函数（包含单条/批量预览与入库应用），校验并拒斥超长或语法非法正则表达式，避免卡顿与崩溃。
3. **Dexie v3 无损本地持久化 (`@lantern/storage-dexie`)**：新增 `actionRules` 表（`id, enabled, sortOrder`），从 v2 平滑升级，保留现有 `groups`、`feeds`、`articles` 与 `snippets` 数据，并在 `upsertArticles` 保留既有文章人工状态的边界外对新文章生效。
4. **工作区编排与一键追溯 (`@lantern/app-state`)**：在工作区上下文新增规则增删改、启停、排序、**实时试运行预览（Dry-Run Preview）** 与 **显式历史回溯应用（Retroactive Apply）**；刷新拉取时自动按序将启用规则应用于新入库文章。
5. **现代博物规则弹窗 (`@lantern/web`)**：在侧栏底部与命令面板（`⌘K`）提供克制的「降噪规则」入口与管理弹窗，支持实时显示命中篇数与样本文档标题，零 `transition-all`，延续纯白棉纸 + 藏蓝主墨 + 朱砂正红 `#c83226` 视觉秩序。

### Non-Goals（本阶段明确不做）

- 不支持外发 Webhook、自定义 JavaScript 代码钩子（`eval` / `Function`）或后台云端推送。
- 不含 AI 提示词摘要/翻译动作（AI 逐段对照与 Obsidian 导出留待后续阶段）。

## Capabilities

### New Capabilities

- `declarative-action-rules`: 纯本地声明式条件匹配、安全正则保护、新文章自动入库处置与不破坏既有状态的多场景规则引擎。

### Modified Capabilities

- `local-persistence-and-sync`: 增加 Dexie v3 `actionRules` 本地无损持久化、订阅/分组删改的引用安全处理与增量入库流水线集成。
- `web-reader-workspace`: 增加侧栏与命令面板规则管理弹窗、实时匹配预览计数及显式回溯应用交互。

## Impact

- `packages/protocol/src/index.ts`
- `packages/feed-engine/src/`（新增 `rules.ts` 与单元测试）
- `packages/storage-dexie/src/index.ts`（Dexie schema v3 升级）
- `packages/app-state/src/index.tsx`（规则 state、CRUD、预览与 refresh 入库挂载）
- `apps/web/src/components/ActionRulesDialog.tsx`、`apps/web/src/components/CommandPalette.tsx`、`apps/web/src/App.tsx`
- `DESIGN.md`、`WORKLOG.md`
