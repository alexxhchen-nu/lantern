# Tasks: Stage 1 In-App Home Sky

## 1. 无 DOM 状态扩展 / App-State Extension

- [x] 1.1 在 `packages/app-state` 中扩展 `SmartView` 加入 `"home"`、新增 `HomeLayout = "editorial" | "card" | "list"`（默认 `"editorial"`）与 `openArticleFromHome(articleId)` 方法，并编写 Vitest 单元测试验证通过。

## 2. 首页纯白画册组件 / HomeSkyView Component

- [x] 2.1 在 `apps/web/src/components/HomeSkyView.tsx` 实现「首页 / 今日天幕」组件：透明底灯笼轻徽标、三布局切换（竖细线杂志栏 / 卡片网格 / 紧凑列表）、默认隐藏封面（跟随 `showCovers` 开关）与清空态回落，并编写 OpenSpec 场景 Vitest 测试验证默认无封面与三布局切换。
- [x] 2.2 将「首页」接入 `apps/web/src/App.tsx` 侧栏首位与 `CommandPalette`，点击首页文章平滑切入居中阅读器并在阅读器顶部提供一键返回「首页」，编写 Vitest 场景测试验证完整往返闭环。

## 3. 全量校验与实拍验收 / Verification & Visual Audit

- [x] 3.1 运行 `pnpm typecheck`、`pnpm test`、`pnpm --filter @lantern/web build` 及 `shoot.mjs` 1440×900 与 390×844 实拍验证零报错与零横向溢出，并在 `WORKLOG.md` 记录变更后准备 PR。

## Workflow follow-up

- 实现 PR 合并后，通过 OpenSpec archive 流程将 `stage1-inapp-home-sky` 合并入 `openspec/specs/`。
