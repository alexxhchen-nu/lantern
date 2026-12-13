# 变更提案：订阅源管理、OPML 导出与 Apple News 启发式布局精修 / Proposal: Feed Management, OPML Export & Apple News–Inspired Layout Refinement

## Why

1. **订阅管理闭环缺失（3A）**：用户目前可以导入 OPML 或添加 `rsshub://` 订阅源，但无法在界面中退订、按分组整理或重命名订阅源、触发单源刷新或导出 OPML 2.0 备份，数据进得来却管不住、带不走。
2. **多栏与首页排版比例偏紧**：参考 Apple News（iOS，见下方 Mobbin 参照）的版面呼吸感、发布者先行层级与「Following / Channels」清晰管理交互，Lantern 当前的居中阅读三栏宽度配比（`16% / 59% / 25%`）、首页居中徽章式天幕头图以及略显拥挤的时间线行距需要系统性精修，让信息层级更清楚、留白更从容。

## What Changes

### 1. 订阅源管理、分组与 OPML 2.0 导出（3A）
- **协议与持久化（`@lantern/protocol`, `@lantern/storage-dexie`, `@lantern/feed-engine`, `@lantern/app-state`）**：
  - 在 `StorageAdapter` 新增 `deleteGroup(groupId)`（删除分组时将其下订阅源的 `groupId` 重置为 `null`，绝不误删订阅与文章）；在 `@lantern/app-state` 完整水合并管理 `groups`（`createGroup`、`renameGroup`、`deleteGroup`、`assignFeedGroup`、`renameFeed`）。
  - 在 `@lantern/feed-engine` 新增纯函数 `serializeOpml(groups, feeds)` 生成标准 OPML 2.0 XML（保留原始 `rsshub://` 地址与分组嵌套大纲，转义 XML 特殊字符）；在 `useLanternWorkspace` 暴露 `exportSubscriptionsToOpml()`。
- **侧栏 Apple News 式「管理」模式与单源操作（`apps/web`）**：
  - 侧栏「我的天幕」顶部新增「管理 / 完成」切换与「导出 OPML」快捷入口：支持折叠/展开分组、新建/重命名/删除分组、为订阅源改名或调整分组、单源手动刷新以及两步确认退订（「取消订阅」→「确认退订」，调用 `removeFeed` 级联移除源与文章）。
- **阅读器底部悬浮胶囊更多菜单（`data-lantern-region="toolbar"`）**：
  - 在悬浮胶囊右侧新增轻量 `...` 更多操作浮层（遵循 Apple News 文章页分享/管理菜单层级）：「复制文章链接」「前往所属订阅源」「取消订阅该源」（二次确认）。

### 2. Apple News 启发式版面精修（保留现代博物视觉骨架）
- **首页天幕（`HomeSkyView.tsx`）**：
  - 报头改为 Apple News 式左对齐编辑刊头（「今日天幕」主标 + `tabular-nums` 本地日期副标 + 右侧视图切换胶囊 + `0.5px` 极细分割线），保留居中三栏视觉秩序并去掉冗余大图占高；
  - 在「杂志栏」与「卡片」视图首篇引入头条焦点（Lead Story）宽幅/主次层级，次要条目保留 16px–20px 垂直呼吸留白与发布者先行元数据。
- **三栏比例与阅读器/时间线节奏（`App.tsx`）**：
  - 桌面三栏默认宽比调整为更舒展的 `18%`（左导航）/ `56%`（居中阅读）/ `26%`（右时间线）；
  - 阅读区文章头部突出订阅源发布者导航芯片（可点击前往该源）+ `Cal Sans` 标题 + `0.5px` 分割线元数据；
  - 时间线列表行加大纵向留白（`py-4`），统一「发布者先行 · 简洁两行标题 · 静默底栏时间与单行摘录」三段式节奏。

## Capabilities

### New Capabilities
- 无 / None（均扩展已有主规格）。

### Modified Capabilities
- `local-persistence-and-sync`: 新增 `Group` 分组持久化和删除安全契约（置空 `feed.groupId` 不误删文章）及 OPML 2.0 导出（保留 `rsshub://` 与分组层级）。
- `home-sky-overview`: 更新首页天幕刊头排版与头条焦点层级（左对齐刊头、本地日期、`0.5px` 极细线与主次呼吸节奏）。
- `web-reader-workspace`: 更新桌面三栏默认比例、阅读器头部发布者导航、悬浮胶囊 `...` 菜单，以及侧栏「管理」模式（可折叠分组、单源刷新/重命名、两步退订与 OPML 导出）。

## Impact

- `packages/protocol`、`packages/storage-dexie`、`packages/feed-engine`、`packages/app-state`：扩展 `StorageAdapter.deleteGroup`、OPML 2.0 序列化与工作区分组/源管理动作。
- `apps/web`：更新 `App.tsx`、`HomeSkyView.tsx`、`CommandPalette.tsx` 与单测，保持零 `transition-all` 与现代博物 / 中国色 `>= 4.5:1` 对比度。
- `DESIGN.md`、`WORKLOG.md`：同步记录三栏配比、Apple News 启发式刊头层级与 OPML 导出/退订交互。
