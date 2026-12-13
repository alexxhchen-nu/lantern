# 实施任务清单 / Tasks: stage1-feed-management-apple-news-layout

## 1. 协议、存储、OPML 2.0 导出与无头状态（Protocol, Storage, OPML Export & App State）

- [x] 1.1 在 `packages/protocol/src/index.ts` 为 `StorageAdapter` 新增 `deleteGroup(groupId: string): Promise<void>` 并更新契约测试，运行 `mise x -- pnpm --filter @lantern/protocol test && mise x -- pnpm --filter @lantern/protocol build` 确认通过。
- [x] 1.2 在 `packages/storage-dexie/src/index.ts` 的 `DexieStorageAdapter`（事务）与 `MemoryStorageAdapter` 实现 `deleteGroup(groupId)`：移除目标分组并将所属订阅源的 `groupId` 重置为 `null`（绝不删除订阅或文章），补充单测并运行 `mise x -- pnpm --filter @lantern/storage-dexie test && mise x -- pnpm --filter @lantern/storage-dexie build` 确认通过。
- [x] 1.3 在 `packages/feed-engine/src/opml.ts`（并从 `src/index.ts` 导出）新增纯函数 `serializeOpml(groups, feeds, options)` 生成标准 OPML 2.0 XML（保留 `rsshub://` 原始地址、嵌套分组大纲与 XML 转义），补充与 `parseOpml` 的往返单测并运行 `mise x -- pnpm --filter @lantern/feed-engine test && mise x -- pnpm --filter @lantern/feed-engine build` 确认通过。
- [x] 1.4 在 `packages/app-state/src/index.tsx` 水合并管理 `groups`（导入 OPML/Starter Pack 时自动补齐分组记录），新增 `createGroup`、`renameGroup`、`deleteGroup`、`assignFeedGroup`、`renameFeed` 与 `exportSubscriptionsToOpml`，在 `packages/app-state/src/*.test.*` 补充完整单测后运行 `mise x -- pnpm --filter @lantern/app-state test && mise x -- pnpm --filter @lantern/app-state build` 确认通过。

## 2. 侧栏管理模式、OPML 导出与悬浮胶囊更多菜单（Sidebar Manage Mode, OPML Export & Dock Menu）

- [x] 2.1 在 `apps/web/src/App.tsx` 侧栏「我的天幕」区域接入分组折叠列表、「管理 / 完成」切换、「导出 OPML」下载按钮、新建/重命名/删除分组、单源刷新、单源重命名与分组调整，以及「取消订阅 → 确认退订」两步确认交互，并确保零 `transition-all`。
- [x] 2.2 在 `apps/web/src/App.tsx` 底部悬浮阅读胶囊（`data-lantern-region="toolbar"`）新增 `...` 更多操作浮层（「复制链接」「前往所属订阅源」「取消订阅该源」二次确认），并在 `apps/web/src/App.test.tsx` 补充侧栏分组/改名/导出 OPML/两步退订与胶囊更多菜单场景测试，运行 `mise x -- pnpm --filter @lantern/web test` 确认通过。

## 3. Apple News 启发式版面精修（Apple News–Inspired Layout Refinements）

- [x] 3.1 精修 `apps/web/src/components/HomeSkyView.tsx`：升级为左对齐「今日天幕」刊头 + `tabular-nums` 本地日期 + 右侧布局切换胶囊 + `0.5px` 极细线；在「杂志栏」与「卡片」布局为首篇文章赋予 Lead Story 焦点层级与 `16px–20px` 呼吸留白，保持默认隐藏封面且支持首字母线框方块。
- [x] 3.2 精修 `apps/web/src/App.tsx` 三栏比例与阅读/列表节奏：桌面三栏调整为 `18% / 56% / 26%`（首页 `18% / 82%`），在阅读区头部突出发布者可点击芯片，加宽时间线行内距（`py-4`）并统一发布者先行层级，在 `apps/web/src/App.test.tsx` 补充/校验首页与阅读器版面场景并运行 `mise x -- pnpm --filter @lantern/web test` 确认全部通过。

## 4. 文档更新与全仓集成校验（Docs & Workspace Verification）

- [x] 4.1 同步更新 `DESIGN.md` 记录桌面三栏比例（`18% / 56% / 26%`）、Apple News 启发式刊头/Lead Story 层级、侧栏「管理」两步退订与 OPML 2.0 导出交互，并在 `WORKLOG.md` 顶部追加双语工作日志条目。
- [x] 4.2 运行全仓集成检查：`mise x -- pnpm typecheck`、`mise x -- pnpm test`、`mise x -- pnpm build` 与 `mise x -- openspec validate stage1-feed-management-apple-news-layout --strict`，确认全部 0 错误通过且 `apps/web/src` 无 `transition-all`。

## Workflow follow-up

- 在分支上提交更改并针对 `main` 创建 PR，等待审阅合并。
- PR 合并后执行 `/openspec-archive-change` 将 3 份 delta 规格同步至 `openspec/specs/` 并归档本变更，随后推进第 2 项（Cloudflare 双 Worker 部署与真源联调）。
