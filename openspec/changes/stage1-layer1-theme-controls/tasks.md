# Tasks: stage1-layer1-theme-controls

## 1. 协议与无头状态（Protocol & App-State）

- [x] 1.1 在 `packages/protocol/src/index.ts` 定义平台无关的第 1 层外观类型（`ThemePreset`、`ColorSchemePreference`、`ResolvedColorScheme`、`AppearancePreferences`），在 `packages/protocol/src/index.test.ts` 补齐类型/契约断言并运行 `mise x -- pnpm --filter @lantern/protocol test` 通过。
- [x] 1.2 在 `packages/app-state/src/index.tsx` 实现默认外观常量 `DEFAULT_APPEARANCE_PREFERENCES`、边界钳制工具（`clampFontScale`、`clampGlassBlur` `0`–`32`、`clampGlassOpacity` `0.55`–`1.00`、`clampReadingMeasure` `34`–`46`、`sanitizeAppearancePreferences`），以及 `useLanternWorkspace` 对外观字段的读写、初始化注入和 `resetAppearance()`（不动第 2 层 `snippets` 与代理设置）；运行 `mise x -- pnpm --filter @lantern/protocol build` 后执行 `mise x -- pnpm --filter @lantern/app-state test` 覆盖全部无头钳制与复位用例。

## 2. 三层令牌、八套配色与液态玻璃无障碍回退（Tokens & Liquid Glass CSS）

- [x] 2.1 在 `apps/web/src/styles/tokens.css` 与 `apps/web/src/styles/globals.css` 保留纯白 `cotton` + `light` 默认值及 `@theme inline` 映射，补充 `ivory`、`celadon`、`bamboo` 在 `:root[data-lantern-preset]` 与 `:root[data-lantern-theme="light" | "dark"]` 下的完整 8 套语义色盘（含 `--lantern-glass-rgb`、`--lantern-measure`、`--lantern-glass-blur`、`--lantern-glass-opacity`、`color-scheme`），新增 `.lantern-glass-surface` 与 `@media (prefers-reduced-transparency: reduce)` / `@media (prefers-contrast: more)` 不透明回退，并修复深色下 `.lantern-paper-grain` 与 `::selection`；确认 `tokens.css` / `globals.css` 无 `transition-all`。
- [x] 2.2 在 `apps/web/src/lib/appearance.test.ts` 新增 8 套配色全量 WCAG AA 对比度计算测试，验证 `title/canvas`、`body/canvas`、`muted/canvas`、`muted/surface-soft`、`accent/canvas`、`seal/canvas` 与 `primary-foreground/accent` 全部 `>= 4.5:1` 且深色表面无 `#000000`，运行 `mise x -- pnpm --filter @lantern/web test` 验证通过。

## 3. 同步本地持久化与系统明暗监听（Appearance Persistence & Pre-Paint Apply）

- [x] 3.1 新建 `apps/web/src/lib/appearance.ts`，实现 `resolveColorScheme`、`applyAppearanceToDocument`、`readAppearancePreferences`、`saveAppearancePreferences` 与 `subscribeSystemColorScheme`（使用 `localStorage` 键 `lantern.appearance.v1`，并在无 `localStorage` 或损坏 JSON 下安全捕获回退默认值），同时在 `apps/web/src/main.tsx` 挂载前调用首次同步应用防止深色 FOUC。
- [x] 3.2 在 `apps/web/src/lib/appearance.test.ts` 补齐 `localStorage` 读写、损坏数据兜底、`system` 模式响应 `matchMedia("(prefers-color-scheme: dark)")` 变化、以及 `document.documentElement` 属性/CSS 变量同步断言，运行 `mise x -- pnpm --filter @lantern/web test` 验证通过。

## 4. Web 控制面板、深色交互兼容与场景测试（Web UI & Scenarios）

- [x] 4.1 更新 `apps/web/src/components/WelcomeGallery.tsx` 主按钮为 `bg-[var(--primary)] text-[var(--primary-foreground)]`，更新 `apps/web/src/App.tsx` 阅读区 `<article>` 使用 `max-w-[var(--lantern-measure,39rem)]`、悬浮胶囊与控制抽屉使用 `.lantern-glass-surface`、并同步系统明暗变化与持久化存储；更新 `apps/web/src/components/CommandPalette.tsx` 支持快捷切换浅色/深色/跟随系统。
- [x] 4.2 更新 `apps/web/src/components/ReadingControlsDrawer.tsx` 新增中国色预设选择、浅/深/跟随系统切换、液态玻璃模糊度与通透度滑块、正文字数行宽滑块及「恢复默认外观」按钮（禁止在交互控件使用 `transition-all`，不新增多余 `role="status"`）。
- [x] 4.3 在 `apps/web/src/App.test.tsx` 新增对应 OpenSpec 场景的端到端组件测试（默认纯白无回归、预设切换、浅/深/跟随系统同步、玻璃滑块钳制、行宽调整、重载恢复且不覆盖第 2 层片段、恢复默认保留片段与 `?safe_mode=1`），运行 `mise x -- pnpm --filter @lantern/web test` 全部通过。

## 5. 文档对齐与全仓验证（Docs Alignment & Integration Verification）

- [x] 5.1 更新 `DESIGN.md`，记录第 1 层官方中国色预设、明暗切换与液态玻璃开关已正式启用并保留 `cotton` 纯白默认质感；分别运行 `mise x -- pnpm typecheck`、`mise x -- pnpm test`、`mise x -- pnpm build`，确认全仓 6 个工程类型检查、全量测试与生产构建均以 exit 0 通过。
- [x] 5.2 在 `WORKLOG.md` 文首追加双语工作日志（America/Chicago 日期、变更 id `stage1-layer1-theme-controls`、改动摘要、测试结果、后续计划与 PR 链接占位/更新），准备开 PR。

## Workflow follow-up

- 审批并完成实现、合入 PR 后，执行 `/openspec-archive-change` 将增量规格合并至 `openspec/specs/live-theme-customization/spec.md` 并归档变更目录。
