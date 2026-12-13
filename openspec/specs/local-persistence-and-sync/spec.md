# local-persistence-and-sync Specification

## Purpose

定义 Lantern 本地 Dexie 无损持久化与水合、并发受限的多源刷新编排、`DOMPurify` 正文 HTML 清洗及 Web 端代理配置与克制刷新交互。Defines lossless Dexie persistence and hydration, bounded multi-feed refresh orchestration, `DOMPurify` HTML sanitization, and Web proxy configuration with calm refresh triggers.

## Requirements

### Requirement: Lossless storage persistence and Dexie hydration
存储与状态层 MUST 支持订阅级联删除、片段删除及保留既有 `isRead`/`isStarred`/`isArchived` 的无损入库（缺失 `isArchived` 的既有本地记录视为 `false`），启动时异步水合并暴露 `isHydrated` 避免闪现欢迎页，且写穿所有用户改动。

Storage and state SHALL support cascade feed deletion, snippet deletion, lossless article upserts preserving `isRead`/`isStarred`/`isArchived` (treating legacy records missing `isArchived` as `false`), async startup hydration with `isHydrated`, and write-through persistence.

#### Scenario: Reading state and snippets survive workspace remount
- **GIVEN** 用户导入了订阅源并将某篇文章标记为已读、星标与归档，同时添加了一条启用中的 CSS 片段
- **WHEN** 应用重新挂载并从本地存储完成水合
- **THEN** 订阅、文章列表、该文章的已读/星标/归档状态以及 CSS 片段完整恢复，且水合过程中不闪现首次欢迎画册

#### Scenario: Re-fetching existing articles preserves read and star states
- **GIVEN** 本地存储已存在某篇文章且用户已将其设为 `isRead: true`、`isStarred: true` 与 `isArchived: true`
- **WHEN** 订阅刷新再次拉取并写入包含同一文章 `id`（默认未读未星标未归档）的解析结果
- **THEN** 存储中的该文章依然保持 `isRead: true`、`isStarred: true` 与 `isArchived: true`

### Requirement: Orchestrated multi-feed refresh with error isolation
工作区 MUST 提供 `refreshFeed` 与 `refreshAllFeeds`（并发上限 4）：携带 `etag`/`lastModified` 抓取，304 仅更新抓取时间，200 解析入库并更新缓存头，单源失败隔离不中断其他源。

The workspace SHALL provide `refreshFeed` and `refreshAllFeeds` (max concurrency 4) using conditional headers, handling 304/200 cleanly, and isolating per-feed errors.

#### Scenario: Mixed 200, 304, and failing feeds complete cleanly
- **GIVEN** 工作区存在 3 个订阅源：源 A 返回 200 新文章，源 B 返回 304 Not Modified，源 C 网络超时或返回损坏 XML
- **WHEN** 用户触发全部刷新
- **THEN** 源 A 新文章入库并更新缓存头，源 B 原有文章保持不变且更新抓取时间，源 C 记录可读的独立错误状态而不影响 A 与 B

### Requirement: DOMPurify sanitization for live external article HTML
阅读器在渲染外部文章的 `contentHtml` 前 MUST 通过经过安全策略配置的 HTML 清洗器过滤危险载荷，彻底移除 `<script>`、内联事件属性（如 `onerror`、`onload`）及 `javascript:` 协议链接，并为外链补充 `target="_blank" rel="noopener noreferrer"`。

Before rendering external `contentHtml`, the reader SHALL sanitize the HTML to strip `<script>` elements, inline event handlers (`onerror`, `onload`, etc.), and `javascript:` URLs while adding `target="_blank" rel="noopener noreferrer"` to external links.

#### Scenario: XSS payload inside live article HTML is neutralized
- **GIVEN** 一篇真实抓取文章的正文包含 `<img src=x onerror=alert(1)>`、`<script>alert(2)</script>` 与 `<a href="javascript:alert(3)">链接</a>`
- **WHEN** 阅读器渲染该文章正文
- **THEN** 危险脚本、事件属性与 `javascript:` 协议均被剥离，安全段落与文本正常显示

### Requirement: Web proxy fetcher configuration and calm refresh triggers
`apps/web` MUST 通过环境变量或本机 `localStorage` 装配 `WorkerProxyFetcher`（绝不提交密钥）并在测试保留 `MockFetcher`；界面提供侧栏/命令面板/`r` 快捷键刷新与克制错误提示。

`apps/web` SHALL wire `WorkerProxyFetcher` via env or `localStorage` (no committed secrets), keep `MockFetcher` for tests, and provide calm refresh triggers (`r`, sidebar, command palette) with per-feed errors.

#### Scenario: Pressing r triggers feed refresh and surfaces per-feed errors calmly
- **GIVEN** 用户处于已订阅工作区且焦点不在文本输入框内
- **WHEN** 用户按下 `r` 键触发刷新，其中一个订阅源抓取失败
- **THEN** 工作区向已注入的 `FeedFetcher` 发起刷新并在侧栏/控制区域展示克制的单源错误提示，工作区其余内容正常可读

### Requirement: Feed group persistence and OPML 2.0 export
存储与状态层 SHALL 支持订阅分组（`Group`）的增删改、将订阅归入或移出分组、在删除分组时仅置空所属订阅的 `groupId` 而不级联删除订阅与文章，并提供纯函数 OPML 2.0 导出（保留 `rsshub://` 原始地址与分组嵌套大纲，正确转义 XML 特殊字符）。

#### Scenario: Creating, renaming, and safely deleting a feed group
- **GIVEN** 工作区中存在若干订阅源及关联文章，其中两个源归属分组 `Design`
- **WHEN** 用户新建或重命名分组并将其中一个订阅源移出，随后删除该分组
- **THEN** 分组本身从持久化存储中移除，该分组下保留的订阅源 `groupId` 重置为 `null` 且其订阅与文章完整保留

#### Scenario: Exporting subscriptions generates OPML 2.0 preserving rsshub URLs and groups
- **GIVEN** 工作区存在已分组的 `rsshub://sspai/matrix` 订阅与未分组的 HTTP RSS 订阅
- **WHEN** 用户触发 OPML 导出
- **THEN** 系统生成合法 OPML 2.0 XML，包含转义后的分组嵌套 `<outline>` 与未分组 `<outline>`，且保留原始 `rsshub://sspai/matrix` 地址
