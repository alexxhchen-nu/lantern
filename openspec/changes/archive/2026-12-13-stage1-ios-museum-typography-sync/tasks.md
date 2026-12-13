# 实施任务清单 / Tasks: stage1-ios-museum-typography-sync

## 1. 协议、存储与无头状态（Protocol, Storage & App State）

- [x] 1.1 在 `packages/protocol/src/index.ts` 将 `ThemePreset` 扩展为 `"museum" | "cotton" | "ivory" | "celadon" | "bamboo"`，为 `Article` 增加 `isArchived?: boolean`，在 `StorageAdapter` 增加 `toggleArticleArchive(articleId, isArchived)`，更新并运行 `mise x -- pnpm --filter @lantern/protocol test && mise x -- pnpm --filter @lantern/protocol build` 确认通过。
- [x] 1.2 在 `packages/storage-dexie/src/index.ts` 升级 `LanternDexieDatabase` 至 `version(2)` 索引 `isArchived`，在 Dexie 与内存适配器中实现 `toggleArticleArchive`，并更新 `upsertArticles` 在重抓合并时无损保留 `isRead`、`isStarred` 与 `isArchived`（缺失视为 `false`）；补充单测并运行 `mise x -- pnpm --filter @lantern/storage-dexie test && mise x -- pnpm --filter @lantern/storage-dexie build` 确认通过。
- [x] 1.3 在 `packages/app-state/src/index.tsx` 将 `DEFAULT_APPEARANCE_PREFERENCES.preset` 切换为 `"museum"`、合法预设集合包含 `"museum"`、更新 `filterArticlesByView`（除 `starred` 外默认排除已归档文章）并新增 `toggleArchive(articleId)` 写穿方法；在 `packages/app-state/src/*.test.*` 补充默认 `museum`、重置回退 `museum`、归档过滤与星标归档保留场景测试，运行 `mise x -- pnpm --filter @lantern/app-state test && mise x -- pnpm --filter @lantern/app-state build` 确认通过。

## 2. 字体资产、现代博物配色与中英混排样式（Fonts, Museum Tokens & Typography）

- [x] 2.1 从 `alexxhchen-nu/lantern-ios` 同步轻量单字重 `CalSans` 字体文件与 `CalSans-OFL.txt` 到 `apps/web/public/fonts/`（确认单文件体积远低于 1MB，不含 >10MB 全量中文字体），并在 `THIRD-PARTY.md` 补充 SIL OFL 1.1 署名与许可记录，检查文件与体积达标。
- [x] 2.2 在 `apps/web/src/styles/tokens.css` 与 `apps/web/src/styles/globals.css` 新增 `:root[data-lantern-preset="museum"]` 浅/深色令牌并设为默认（浅色 `#FFFFFF`/`#22356F`/`#596893`/`#EDEFF3`/`#C97B63`，深色 `#0E1428`/`#F9F5EB`/`#989FB3`/`#D3937E`，无 `#000000`），定义 `Cal Sans` `@font-face`（`font-display: swap`）、`--lantern-font-display` / `--lantern-font-ui` / 三档 `--lantern-font-body`、左对齐与 `tabular-nums` 及标点微调，并保持 `cotton`/`ivory`/`celadon`/`bamboo` 完整可用。
- [x] 2.3 更新 `apps/web/src/lib/appearance.ts`、`apps/web/index.html`（默认 `data-lantern-preset="museum"`，精简增量字体链接）与 `apps/web/src/lib/appearance.test.ts`，在单测中校验全部 5 套预设 × 浅/深 10 组配色的正文/标题/辅助/按钮对比度 `>= 4.5:1`（以及 `museum` 陶土红不用于正文），运行 `mise x -- pnpm --filter @lantern/web test` 确认 `appearance.test.ts` 通过。

## 3. 阅读工作区、首字母方块与归档交互（Reader UI, Monograms & Archive Controls）

- [x] 3.1 更新 `apps/web/src/components/ReadingControlsDrawer.tsx` 与 `apps/web/src/components/CommandPalette.tsx`，将 `museum`（现代博物）置于预设首项并更新 3 档正文体命名/副标题（现代博物 `Cal Sans + 思源黑体`、宋韵画册、温润文楷）与命令面板快捷切换选项；在组件测试中验证预设切换与「恢复默认外观」回到 `museum`。
- [x] 3.2 更新 `apps/web/src/App.tsx` 与 `apps/web/src/components/HomeSkyView.tsx`：在阅读器底部悬浮胶囊（`data-lantern-region="toolbar"`）、行操作与快捷键 `e`（非输入框焦点）接入 `toggleArchive`（使用主墨色 `--lantern-ink-title`，不用陶土红）；在时间线搜索与常规列表排除已归档文章；同步 0.5px 极细线、`--lantern-seal` 未读点与 `showCovers` 开启且无缩略图时的首字母线框方块（`0.5px` 18% 主墨描边、`rounded-[3px]`）。
- [x] 3.3 在 `apps/web/src/App.test.tsx` 按 OpenSpec 场景补充测试（首屏默认 `museum`、无图首字母线框方块、关闭封面时全宽展开、按 `e` 或点击归档移除出普通列表与搜索但保留在「星标」视图），运行 `mise x -- pnpm --filter @lantern/web test` 确认全部通过。

## 4. 文档、ADR 同步与全仓集成校验（Docs, ADR Sync & Workspace Verification）

- [x] 4.1 同步更新 `DESIGN.md`、`docs/adr/0004-theme-and-design-system.md` 与 `openspec/config.yaml` 中「字体未决 / cotton 默认」旧表述，在顶部追加 `WORKLOG.md` 双语工作日志条目，并核对 `git diff` 未遗留旧默认值与未提交密钥。
- [x] 4.2 运行全仓集成检查：`mise x -- pnpm typecheck`、`mise x -- pnpm test`、`mise x -- pnpm build` 与 `mise x -- openspec validate stage1-ios-museum-typography-sync --strict`，确认全部 0 错误通过且 `apps/web/src` 无 `transition-all`。

## Workflow follow-up

- 在分支上提交更改并针对 `main` 创建 PR，等待审阅合并。
- PR 合并后执行 `/openspec-archive-change` 将 3 份 delta 规格同步至 `openspec/specs/` 并归档本变更。
