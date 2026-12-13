# 提案：同步 iOS「现代博物」视觉、中英混排字体与归档/首字母方块 / Proposal: Sync iOS Modern Museum Theme, CJK-Latin Typography, and Archive/Monogram

## Why

[alexxhchen-nu/lantern-ios](https://github.com/alexxhchen-nu/lantern-ios) 已先一步定案 Lantern 的品牌视觉基准：「现代博物（Modern Museum）」藏蓝与陶土红配色、`Cal Sans` 单字重层级、`EditorialRule` 极细线、无图首字母线框方块以及文章归档工作流；而 Web 端当前仍以 `cotton` 黑墨默认、混排字体未定案，且缺少归档状态。本次同步将 Web 端与 iOS 端收敛到同一品牌体验，同时保留此前已交付的 4 套中国色预设与第 1/2 层开放能力。

[alexxhchen-nu/lantern-ios](https://github.com/alexxhchen-nu/lantern-ios) has already established Lantern's flagship visual identity—the Modern Museum navy/terracotta palette, `Cal Sans` single-weight hierarchy, `EditorialRule` hairlines, initial-letter monogram tiles, and article archiving—while the Web app still defaults to `cotton`, leaves CJK-Latin typography unfinished, and lacks archive state. This change aligns the Web app with iOS while preserving the four existing `zhongguose` presets and Layer 1/2 customization.

## What Changes

- **现代博物（`museum`）成为默认第 1 层预设（保留 4 套中国色）**：
  - 在 `ThemePreset` 新增 `museum` 并设为默认值；保留 `cotton`、`ivory`、`celadon`、`bamboo`，共 5 套预设（10 组浅/深配色）。
  - 浅色 `museum`：`#FFFFFF` 纯白画布、藏蓝墨 `#22356F`（标题/正文/主按钮/归档操作）、派生灰蓝 `#596893`（5.5:1）、浅灰蓝衬底 `#EDEFF3`、10% 藏蓝极细线 `0.5px`、陶土红 `#C97B63`（仅限未读圆点与星标，禁用于正文）。
  - 深色 `museum`：`#0E1428` 深海靛（非 `#000000`）、暖奶白 `#F9F5EB`、派生灰蓝 `#989FB3`（>= 4.5:1）、提亮陶土 `#D3937E`（仅限未读点与星标）。
  - 「恢复默认外观」回到 `museum` + `light` + `sans`，不动第 2 层 CSS 片段与代理设置。
- **中英混排字体系统定案（方案 A：`Cal Sans` + 3 档中文正文体）**：
  - 标题、导航、UI 与 `sans` 模式引入单字重 `Cal Sans`（SemiBold，SIL OFL 1.1），与中文无衬线（`Noto Sans SC`、`PingFang SC`、`Microsoft YaHei`）混排；层级通过字号、字距、行高与墨色区分（不加伪粗体），左对齐并启用 `tabular-nums` 等宽数字。
  - 正文保留 3 档切换：`sans`（现代博物：`Cal Sans` + `Noto Sans SC`）、`serif`（宋韵画册：`Newsreader` + `Noto Serif SC`）、`wenkai`（温润文楷：`LXGW WenKai` 轻量子集/按需分片 + `Kaiti SC`）；严禁打包 10MB+ 全量中文字体阻塞首屏。
- **文章归档（`isArchived`）与无图首字母线框方块**：
  - `Article` 协议新增可选字段 `isArchived`（持久化默认 `false`），`StorageAdapter` 新增 `toggleArticleArchive(articleId, isArchived)`；刷新重抓无损保留 `isRead`、`isStarred` 与 `isArchived`。
  - 归档文章离开「全部」「未读」、单订阅视图与搜索结果；已星标但已归档的文章保留在「星标」视图中；提供阅读器底部悬浮胶囊按钮、时间线交互与快捷键 `e`（归档控件使用主墨藏蓝，不用陶土红）。
  - 时间线列表启用封面展示（`showCovers`）且无缩略图时，渲染 iOS 风格首字母线框方块（`0.5px` 18% 主墨描边、微圆角 2px–4px）与 `0.5px` 极细分隔线，以及陶土红未读点。

## Capabilities

### New Capabilities

无（所有能力均扩展或调整既有主规格边界）。 / None (all changes extend or refine existing capabilities).

### Modified Capabilities

- `live-theme-customization`: 将默认主题预设更新为 `museum`（保留 `cotton`/`ivory`/`celadon`/`bamboo`），并定案基于 `Cal Sans` 与 3 档中文正文体的中英混排字体系统及加载性能底线。 / Update default preset to `museum` (retaining existing four `zhongguose` presets) and finalize the `Cal Sans`-led CJK-Latin typography system and loading guardrails.
- `web-reader-workspace`: 同步 iOS 首字母线框方块、0.5px 极细线与未读圆点视觉语言，新增文章归档（`isArchived`）过滤规则、控件及 `e` 快捷键。 / Align article rows with initial monogram tiles, 0.5px hairlines, and accent unread dots, and add article archive (`isArchived`) filtering, controls, and `e` shortcut.
- `local-persistence-and-sync`: 为 `Article`、`StorageAdapter` 与 Dexie/内存适配器增加 `isArchived` 字段与无损合并支持，兼容已有本地数据库。 / Extend `Article`, `StorageAdapter`, and Dexie/memory adapters with `isArchived` persistence and lossless upsert preservation compatible with existing stores.

## Impact

- **协议与状态**：`packages/protocol/src/index.ts`、`packages/storage-dexie/src/index.ts`、`packages/app-state/src/index.tsx` 及对应单测。
- **Web 样式与字体资产**：`apps/web/index.html`、`apps/web/public/fonts/`（轻量 `CalSans-SemiBold.woff2` 与 `CalSans-OFL.txt`）、`apps/web/src/styles/tokens.css`、`apps/web/src/styles/globals.css`、`apps/web/src/lib/appearance.ts`。
- **Web 组件与文档**：`apps/web/src/App.tsx`、`apps/web/src/components/ReadingControlsDrawer.tsx`、`apps/web/src/components/CommandPalette.tsx`、`apps/web/src/components/HomeSkyView.tsx`、`apps/web/src/components/WelcomeGallery.tsx`、`DESIGN.md`、`docs/adr/0004-theme-and-design-system.md`、`WORKLOG.md`。
