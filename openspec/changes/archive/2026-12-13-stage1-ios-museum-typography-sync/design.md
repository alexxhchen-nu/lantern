# 技术设计：同步 iOS「现代博物」视觉、中英混排字体与归档/首字母方块 / Design: Sync iOS Modern Museum Theme, CJK-Latin Typography, and Archive/Monogram

## Context

详见 `proposal.md` 的 Why 部分。当前仓库已完成阶段 1 第 1 层主题控制（`cotton` 默认 + `ivory`/`celadon`/`bamboo`，共 8 组配色）、Obsidian 式 CSS 片段及 Dexie 本地持久化；`DESIGN.md` 与 `docs/adr/0004-theme-and-design-system.md` 此前将中英混排字体列为待定项。另一方面，iOS 端 [alexxhchen-nu/lantern-ios](https://github.com/alexxhchen-nu/lantern-ios) 已确立「现代博物（Modern Museum）」色板、`Cal Sans` SemiBold 单字重层级、0.5px 10% 主墨分割线、首字母线框方块与 `isArchived` 归档语义。

## Goals / Non-Goals

- **Goals**:
  - 将 Web 默认预设切换为 `museum`（现代博物），完整保留 `cotton`、`ivory`、`celadon`、`bamboo`，共 5 套预设 10 组浅/深配色。
  - 落地方案 A 中英混排字体系统：标题/导航/UI 采用轻量自托管 `Cal Sans` SemiBold（SIL OFL 1.1）+ 中文无衬线，正文保留「现代博物 / 宋韵画册 / 温润文楷」3 档，严格避免 >10MB 全量中文字体阻塞首屏。
  - 在协议、Dexie/内存存储与 `@lantern/app-state` 中引入向后兼容的 `isArchived` 归档状态及 `e` 快捷键与操作栏交互。
  - 在时间线列表行同步 0.5px 极细线、`--lantern-seal` 未读点与开启封面时的无图首字母线框方块。
- **Non-Goals**:
  - 本次不修改后端 `apps/proxy`（Hono Worker）抓包协议，不引入账号/云同步，不改写第 2 层 CSS 片段或第 3 层主题包结构。
  - 不删除现有 4 套中国色预设，不用高饱和色做大面积填充，不用陶土红渲染正文文字。

## Decisions

### 1. 「现代博物（Modern Museum）」双模式色板令牌与对比度约束

在 `packages/protocol` 与 `packages/app-state` 中将 `ThemePreset` 扩展为 `"museum" | "cotton" | "ivory" | "celadon" | "bamboo"`，默认 `DEFAULT_APPEARANCE_PREFERENCES.preset = "museum"`。

| Token / 角色 | 浅色 `museum`（iOS `light`） | 深色 `museum`（iOS `dark`） | 说明 |
| --- | --- | --- | --- |
| `--lantern-canvas` | `#ffffff` | `#0e1428` | 纯白纸面 / 深海靛（非 `#000000`） |
| `--lantern-surface-soft` | `#edeff3`（8% 藏蓝混白） | `#151d36`（浅于画布的靛层） | 侧栏、输入框、卡片衬底 |
| `--lantern-surface-hover` | `rgba(34, 53, 111, 0.045)` | `rgba(249, 245, 235, 0.06)` | 行悬停 |
| `--lantern-surface-active` | `rgba(34, 53, 111, 0.09)` | `rgba(249, 245, 235, 0.12)` | 选中项衬底 |
| `--lantern-ink-title` / `--lantern-ink-body` | `#22356f` | `#f9f5eb` | 标题、正文、主按钮、`archive` 颜色 |
| `--lantern-ink-muted` | `#596893`（25% 白混藏蓝，~5.5:1） | `#989fb3`（45% 藏蓝混奶白，>=4.5:1） | 元数据、摘录、辅助标签 |
| `--lantern-accent` | `#22356f` | `#f9f5eb` | 主按钮、高亮、链接、焦点环 |
| `--primary-foreground` | `#ffffff` | `#0e1428` | 主按钮文字（确保反色 >= 4.5:1） |
| `--lantern-seal` | `#c97b63`（~3.2:1，仅图标/圆点） | `#d3937e`（20% 奶白提亮，仅图标/圆点） | 仅用于未读小圆点与星标按钮/图标 |
| `--lantern-hairline` | `rgba(34, 53, 111, 0.10)` | `rgba(249, 245, 235, 0.14)` | 0.5px 极细线 `EditorialRule` |
| `--lantern-hairline-strong` | `rgba(34, 53, 111, 0.16)` | `rgba(249, 245, 235, 0.22)` | 玻璃描边与首字母线框边框（0.5px–1px） |
| `--lantern-glass-rgb` | `255 255 255` | `14 20 40` | 液态玻璃底色 RGB |

- **对比度测试约定**：在 `apps/web/src/lib/appearance.test.ts` 对全 5 套预设 × 2 模式共 10 组配色的全部正文/标题/辅助/主按钮前景色执行 WCAG AA `>= 4.5:1` 自动断言；对 `museum` 的装饰性陶土红 `#C97B63`/`#D3937E`（iOS 设计明确标注对白约 3.2:1 仅限圆点与星标图标），断言其不用于大段正文文本令牌。

### 2. 中英混排字体系统（方案 A：自托管轻量 `Cal Sans` + 3 档正文体）

- **拉丁 `Cal Sans` 资产与合规**：从 `alexxhchen-nu/lantern-ios` 同步 `CalSans-SemiBold.ttf` 转为或直接提供轻量静态字体文件（优先构建或转换自托管 `apps/web/public/fonts/CalSans-SemiBold.woff2` 与 `CalSans-OFL.txt`；若无转换器则随同仓库打包单字重 `CalSans-SemiBold.ttf` <= 100KB 并设置 `@font-face` `font-display: swap; font-weight: 600`），配合 `THIRD-PARTY.md` 声明 SIL OFL 1.1 许可。
- **字体栈与混排细节（`apps/web/src/styles/tokens.css` & `globals.css`）**：
  - `--lantern-font-display` 与 `--lantern-font-ui`：`"Cal Sans", "CalSans-SemiBold", "Noto Sans SC", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif`。
  - 3 档 `--lantern-font-body`（由 `:root[data-lantern-font]` 驱动）：
    - `sans`（现代博物，默认）：`"Cal Sans", "CalSans-SemiBold", "Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif`，`--lantern-body-line-height: 1.85`
    - `serif`（宋韵画册）：`"Newsreader", "Noto Serif SC", "Songti SC", "STSong", serif`，`--lantern-body-line-height: 1.92`
    - `wenkai`（温润文楷）：`"LXGW WenKai", "Kaiti SC", "STKaiti", "Newsreader", serif`，`--lantern-body-line-height: 1.95`
  - **层级与排版属性**：
    - 保留单字重 `Cal Sans` 层级理念：标题与导航禁用伪粗体（不额外强制 `font-weight: 700/800` 触发合成加粗，保持 `600` 并通过 `letter-spacing: -0.015em`、字阶 `--p-scale` 与墨色拉层级）。
    - 阅读正文强制左对齐（`text-align: left`）、`text-wrap: pretty`（标题 `text-wrap: balance`）、`font-variant-numeric: tabular-nums` 用于发布时间与阅读时长等元数据、全角标点在支持的浏览器启用 `text-spacing-trim: space-all` 与 `font-feature-settings: "palt" 1` 温和挤压、不强制引入 >10MB 全量中文静态字体文件。
  - **首屏防阻塞**：`apps/web/index.html` 仅保留轻量拉丁/CJK 增量样式表（`Newsreader`、`Noto Serif SC`、`Noto Sans SC`、`JetBrains Mono`、`display=swap`），`Cal Sans` 本地资源走 `font-display: swap`，`wenkai` 依赖本地安装字体或优雅回退到 `Kaiti SC`/`STKaiti`，确保零 >10MB 阻塞资源。

### 3. 文章归档（`isArchived`）协议、Dexie 兼容与状态过滤

- **协议（`packages/protocol`）**：
  - `Article` 接口新增 `isArchived?: boolean;`（未设置或 `false` 均视为未归档，保障已有本地数据库与 mock fixture 无缝兼容）。
  - `StorageAdapter` 新增 `toggleArticleArchive(articleId: string, isArchived: boolean): Promise<void>;`。
- **Dexie 与内存适配器（`packages/storage-dexie`）**：
  - `LanternDexieDatabase` 从 `version(1)` 平滑升级至 `version(2)`（仅扩展 `articles` 索引为 `"id, feedId, publishedAt, isRead, isStarred, isArchived"` 并在 `upgrade` 钩子或读取端对缺失字段按 `false` 处理，不丢旧数据）。
  - `upsertArticles` 在合并已有记录时同时保留 `isRead`、`isStarred` 与 `isArchived: Boolean(prev.isArchived)`；新增 `toggleArticleArchive` 实现。
- **状态过滤与快捷键（`packages/app-state` & `apps/web`）**：
  - `filterArticlesByView(articles, view, feedId)`：
    - `view === "starred"`：保留全部 `a.isStarred`（含已归档文章，完全对齐 iOS `StarredListView`）。
    - 其他视图（`home`、`unread`、`today`、`all`、单订阅 `feedId`）：先排除 `a.isArchived === true`，再按视图过滤。
  - 全局搜索过滤：同样排除 `a.isArchived === true`，保持与 iOS `SearchListView` 一致。
  - `useLanternWorkspace` 暴露 `toggleArchive(articleId: string)`；阅读器底部悬浮胶囊（`data-lantern-region="toolbar"`）与快捷键 `e`（非输入框焦点）可切换归档/取消归档，归档按钮使用主墨色 `--lantern-ink-title`（不用陶土红 `--lantern-seal`）。

### 4. 时间线行视觉同步（极细线、未读圆点、首字母线框方块）

- **0.5px 极细线**：列表行分隔线与关键结构分割采用 `0.5px`（或兼容视网膜 `border-t-[0.5px]`）`var(--lantern-hairline)`。
- **未读圆点**：所有未读行左侧 `6px` 圆点统一使用 `var(--lantern-seal)`（陶土红 `#C97B63` / 深色 `#D3937E`，其余预设保持各自 `--lantern-seal`），已读后消失且配合字重/字色形成非纯色双编码区分。
- **无图首字母线框方块**：当 `workspace.showCovers === true` 且文章无 `thumbnailUrl` 时，右侧渲染 `52px × 52px` 首字母线框方块：取标题首个字母、数字或汉字并大写（为空兜底 `"•"`），`0.5px` 边框 `var(--lantern-hairline-strong)`、`rounded-[3px]`、透明底、使用 `--lantern-font-display`；当 `showCovers === false` 时文章标题与摘要保持全宽铺满。

## Risks / Trade-offs

- **旧 localStorage 偏好迁移**：用户浏览器中可能已持久化 `lantern.appearance.v1`（例如之前存过 `preset: "cotton"`）。方案：新访问（无缓存）默认 `museum`；若本地已有合法 `preset: "cotton"` 则尊重用户历史选择，点击「恢复默认外观」时恢复为 `museum`。
- **Dexie 版本升级兼容性**：本地已有 IndexedDB `lantern-local-db` v1 记录可能缺少 `isArchived` 属性。方案：`this.version(2)` 提供空/安全升级路径，业务层与过滤器始终以 `Boolean(article.isArchived)` 判定，确保零迁移失败风险。
- **字体许可与体积**：若直接搬运 iOS 仓 `CalSans-SemiBold.ttf`（约 60KB–100KB），须同时在 `apps/web/public/fonts/` 放入 `CalSans-OFL.txt` 并在 `THIRD-PARTY.md` 记档，避免许可遗漏。

## Migration Plan

1. 扩展 `@lantern/protocol`、`@lantern/storage-dexie`、`@lantern/app-state` 并第一时间补齐单测。
2. 引入 `CalSans` 字体文件与许可，更新 `apps/web/index.html`、`tokens.css`、`globals.css`、`appearance.ts` 并扩展 10 组配色 WCAG AA 单测。
3. 更新 `App.tsx`、`ReadingControlsDrawer.tsx`、`CommandPalette.tsx`、`HomeSkyView.tsx`、`WelcomeGallery.tsx`（主题预设选择、归档交互、首字母方块、`0.5px` 极细线与未读点）并补充 `@lantern/web` 测试。
4. 同步更新 `DESIGN.md`、`docs/adr/0004-theme-and-design-system.md`（新增第 5 条/更新说明与现代博物+字体定案记录）和 `WORKLOG.md`，全仓运行 `typecheck`、`test`、`build` 与 `openspec validate --strict`。
