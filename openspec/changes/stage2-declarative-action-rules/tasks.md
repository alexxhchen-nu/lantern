# Tasks: Stage 2A Declarative Action Rules (`stage2-declarative-action-rules`)

## 1. Protocol & Pure Rule Engine
- [x] 在 `packages/protocol/src/index.ts` 新增 `RuleField`、`RuleOperator`、`RuleMatchMode`、`RuleActionType`、`RuleCondition`、`ActionRule` 类型，并在 `StorageAdapter` 增补 `listActionRules` / `upsertActionRule` / `deleteActionRule`。
- [x] 在 `packages/feed-engine/src/rules.ts`（并从 `src/index.ts` 导出）实现 `validateRuleCondition`、`matchesActionRule`、`applyRulesToArticle`、`evaluateRulesOnArticles` 与只读 `previewActionRule`。
- [x] 在 `packages/feed-engine/src/rules.test.ts` 为所有 OpenSpec 条件匹配、安全正则边界与状态合并场景编写单元测试。

## 2. Local Persistence (Dexie v3)
- [x] 在 `packages/storage-dexie/src/index.ts` 升级 `LanternDexieDatabase` 至 v3 新增 `actionRules` 表，并在 `createDexieStorageAdapter` 实现 `listActionRules`、`upsertActionRule` 与 `deleteActionRule`。
- [x] 在 `packages/storage-dexie/src/index.test.ts` 验证 v2 -> v3 无损升级、规则 CRUD 往返以及刷新既有文章时人工状态不被覆盖。

## 3. Workspace State & Ingest Integration
- [x] 更新 `packages/app-state/src/index.tsx`（及测试 Mock adapter）：水合时加载 `actionRules`，暴露 `actionRules`、`saveActionRule`、`toggleActionRule`、`deleteActionRule`、`previewActionRuleMatches` 与 `applyActionRuleRetroactively`；在 `refreshFeed` 入库前仅对新文章执行启用规则求值。
- [x] 在 `packages/app-state/src/workspace.test.tsx` 补充规则持久化、刷新自动命中新文章、保留既有人工状态及显式回溯应用的测试。

## 4. Quiet Web Rules UI
- [x] 新建 `apps/web/src/components/ActionRulesDialog.tsx`，实现规则列表、条件编辑器、正则非法校验提示、实时命中篇数与样本标题预览、启停开关与显式「应用到现有文章」（零 `transition-all`）。
- [x] 在 `apps/web/src/App.tsx` 侧栏底部与 `apps/web/src/components/CommandPalette.tsx` 接入「降噪规则」弹窗入口。
- [x] 在 `apps/web/src/App.test.tsx` 增加 OpenSpec UI 端到端测试（新建规则、查看预览计数、显式应用后匹配文章从当前时间线移除、启停与删除）。

## 5. Documentation & Verification
- [x] 更新 `DESIGN.md` 与 `WORKLOG.md`（America/Chicago 日期、分支与 PR 信息）。
- [x] 运行全仓 `mise x -- pnpm typecheck`、`mise x -- pnpm test`、`mise x -- pnpm build`、`apps/web/src` 零 `transition-all` 扫描与 `mise x -- openspec validate stage2-declarative-action-rules --strict`，确认全部通过后开 PR。
