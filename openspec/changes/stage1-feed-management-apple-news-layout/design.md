# 技术设计：订阅源管理、OPML 导出与 Apple News 启发式布局精修 / Design: Feed Management, OPML Export & Apple News–Inspired Layout Refinement

## Context

详见 `proposal.md` 的 Why 部分。当前仓库已完成 Modern Museum（`museum`）默认色板、`Cal Sans` 中英混排、Dexie v2 归档持久化与无图首字母线框方块，但在订阅源全生命周期管理（分组增删改、单源刷新、退订、OPML 2.0 导出）及桌面版面留白节奏上仍有明显缺口。

本次版面与交互精修显式参照 **Apple News（iOS，Mobbin 馆藏参考，取其版式层级、发布者先行信息流与 Following 管理结构，保留 Lantern 现代博物颜色、字体与液态玻璃体系）**：
- [Apple News — Channels & Topics Following 管理视图（Unfollow 二次确认）](https://mobbin.com/screens/f439304b-5c4a-4c2c-af36-608a1f4e49e1?utm_source=antigravity&utm_medium=ai-assistant&utm_source_platform=mcp) & [Following 列表管理](https://mobbin.com/screens/f7604239-339a-4c74-8ce2-143bb6f85f2a?utm_source=antigravity&utm_medium=ai-assistant&utm_source_platform=mcp)
- [Apple News — 文章顶部发布者栏与右上更多菜单](https://mobbin.com/screens/fb961f8d-fff1-4a77-8a53-511db8c18fe7?utm_source=antigravity&utm_medium=ai-assistant&utm_source_platform=mcp) & [文章分享/管理动作菜单（Copy Link / Go to Channel / Unfollow Channel）](https://mobbin.com/screens/fc1195be-28d0-43e3-9911-2322d8cb6348?utm_source=antigravity&utm_medium=ai-assistant&utm_source_platform=mcp)
- [Apple News — 编辑推荐图文主次节奏](https://mobbin.com/screens/fb28151e-c98d-4d94-821c-56bb13573e9e?utm_source=antigravity&utm_medium=ai-assistant&utm_source_platform=mcp) & [Listen Now / 清晰三段式列表](https://mobbin.com/screens/e1c40ad4-e4e9-445c-bab8-6e66f1fca68f?utm_source=antigravity&utm_medium=ai-assistant&utm_source_platform=mcp)

## Goals / Non-Goals

- **Goals**:
  - 补全 `StorageAdapter.deleteGroup`、`@lantern/feed-engine` 的 OPML 2.0 序列化导出（保留 `rsshub://` 与分组嵌套）及 `@lantern/app-state` 的分组与单源编辑状态树。
  - 在 `apps/web` 侧栏加入简洁的「管理 / 完成」模式（分组折叠、新建/重命名/删除分组、单源刷新、单源重命名、调整分组、两步退订确认与导出 OPML）及悬浮阅读胶囊 `...` 快捷菜单。
  - 以 Apple News 为结构参照精修 `HomeSkyView.tsx` 刊头与 Lead Story 焦点层级、三栏默认比例（`18% / 56% / 26%`）、阅读器发布者芯片及时间线行距与排版节奏。
- **Non-Goals**:
  - 不改变后端 `apps/proxy` 接口，不引入云端账号同步或第 3 层主题包市场，不破坏现有 `museum` / 中国色预设、WCAG AA `>= 4.5:1`、零 `transition-all` 与 `data-lantern-region` 契约。
  - 不在主标题上方新增全大写英文眉标（遵循 `DESIGN.md` 规范：发布者名称保持自然大小写与 `tabular-nums` 副信息）。

## Decisions

### 1. 分组持久化与安全删除策略（`@lantern/protocol`、`@lantern/storage-dexie`、`@lantern/app-state`）
- **`StorageAdapter.deleteGroup(groupId: string)`**：
  - 在 `DexieStorageAdapter` 事务与 `MemoryStorageAdapter` 中同步删除目标分组记录，并将 `feeds` 表中所有 `groupId === groupId` 的订阅重置为 `groupId: null`（转为「未分组」），**绝不**删除订阅源或文章，避免整理文件夹误伤内容。
- **`useLanternWorkspace` 分组与订阅编辑**：
  - 挂载水合时并行加载 `listGroups()`、`listFeeds()`、`listArticles()`、`listSnippets()`。
  - 导入 OPML 或Starter Pack 时若引用了尚不存在的 `groupId`，同步通过 `upsertGroup` 补建对应 `Group`（保留名称与排序）。
  - 暴露：`createGroup(name)`、`renameGroup(groupId, name)`、`deleteGroup(groupId)`、`assignFeedGroup(feedId, groupId)`、`renameFeed(feedId, title)`、`exportSubscriptionsToOpml()`。

### 2. OPML 2.0 纯函数序列化（`@lantern/feed-engine/src/opml.ts`）
- 新增 `serializeOpml(groups: readonly Group[], feeds: readonly Feed[], options?: { title?: string; now?: Date }): string`：
  - 按 `sortOrder` 输出有订阅的分组容器 `<outline text="..." title="...">...</outline>`，分组内嵌套每个订阅源的 `<outline type="rss" text="..." title="..." xmlUrl="..." htmlUrl="..." />`。
  - 未分组（`groupId === null` 或所属分组不存在）的订阅输出为顶层 `<outline>`。
  - `xmlUrl` 原样输出 `feed.rawUrl`（保留 `rsshub://...` 原始协议），并对所有属性值做完整 XML 实体转义（`&`、`<`、`>`、`"`、`'`）。
  - Web 端点击「导出 OPML」时生成 `lantern-subscriptions-YYYY-MM-DD.opml` 触发浏览器下载（纯客户端 Blob + `<a download>`，并在测试环境优雅回退，无需外网）。

### 3. Apple News 启发式版面精修与交互细节
- **首页天幕（`HomeSkyView.tsx`）**：
  - 报头改为左对齐双行编辑刊头：主标 `今日天幕`（`Cal Sans` `1.75rem`）+ 副标本地化日期（`Intl.DateTimeFormat("zh-CN", ...)`，`tabular-nums`，`--lantern-ink-muted`），右侧对齐三态视图胶囊（杂志栏 / 卡片 / 列表），底部分隔采用 `0.5px` `--lantern-hairline-strong`。保留纯文字秩序，取消居中占高插图对首屏文章的挤压。
  - 「杂志栏（editorial）」与「卡片（card）」布局为首篇文章赋予 Lead Story 视觉焦点（桌面端占据两栏宽或置顶双列英雄布局，增大标题字阶并显示较完整导语），其余文章按清晰网格/分栏节奏排列，每卡保持 `16px–20px` 呼吸留白。
- **三栏比例与阅读器/时间线（`App.tsx`）**：
  - `ResizablePanelGroup` 桌面端默认比例从 `16% / 59% / 25%` 调整为 `18% / 56% / 26%`（首页模式 `18% / 82%`），为侧栏分组操作与时间线三段式行提供更从容宽度。
  - 阅读区头部在 `← 首页` 同行或紧下方展示当前订阅源发布者标签芯片（点击直接跳往该源视图），标题下方紧接 `tabular-nums` 日期与 `0.5px` 分割线。
  - 时间线列表行内距由 `py-3.5` 调整为 `py-4`，强化「发布者行（左）+ 相对时间（右）→ 2 行 `Cal Sans` 标题 → 单行静默摘录」的扫描秩序，严格保持 `0.5px` 分割线、`--lantern-seal` 未读圆点与开启封面无图时的 `52px × 52px` 首字母线框方块。
- **侧栏「管理」模式与浮栏 `...` 菜单**：
  - 侧栏分组支持一键折叠/展开；点击「管理」进入编辑模式后，每个分组展示重命名/删除操作，每条订阅展示单源刷新、重命名、分组选择器与「取消订阅」按钮（点击后变为高亮主墨色/安全边框「确认退订」，再点执行 `removeFeed`，避免误触即删）。
  - 悬浮阅读胶囊（`data-lantern-region="toolbar"`）末尾新增 `...` 更多按钮打开轻量弹出面板：支持「复制链接」（调用 `navigator.clipboard.writeText`）、`前往订阅源` 与两步 `取消订阅该源`。

## Risks / Trade-offs

- **已有测试中的 `ResizablePanel` 比例与布局选择器**：调整比例或更改 `HomeSkyView` 刊头后，需核对 `App.test.tsx` 中既有的 `Home Sky` 场景（切换卡片/列表、点击 `← 首页`、无图/有图封面开关），确保全部交互锚点（`data-lantern-screen="home-sky"`、`data-lantern-home-layout`、`data-lantern-home-article`、`data-lantern-region`）100% 保持兼容。
- **两步退订防误删**：仅在用户确认「确认退订」后调用 `removeFeed`，并在退订当前正在阅读的订阅源时将激活状态回退到剩余列表或 `home` 视图，避免空引用错误。
- **浏览器剪贴板 / 下载 API 在 jsdom 测试环境兼容性**：`copyLink` 与 `downloadOpml` 均须对 `navigator.clipboard` 与 `URL.createObjectURL` 做防御性检测并提供降级回调，避免测试环境报错。
