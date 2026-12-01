# RSS 阅读器机制调研

> 本文由调研 Page（[RSS 阅读器机制调研](https://cursor.com/canvas/store-1e28d819-5e9f-4283-9aa0-0039b54ae578/f636ebb6-fea4-4f91-9bf4-8b97e9eea8a3)）转写为 Markdown，表格、示意图和来源链接均保留。原文写于项目定名为 Lantern 之前，文中的「清流」即本项目。原始笔记在 [`NOTES.md`](NOTES.md)。

**摘要：** 9 个架构不同的阅读器如何抓取、同步、接 RSSHub 和让用户改样式，以及清流该借鉴什么。

> **结论：** 先做「浏览器前端 + Cloudflare Worker 薄代理 + 本地存储」，`rsshub://` 在客户端改写成 `rsshub.example.com`，`ACCESS_KEY` 只放在 Worker 里。同时把同步后端做成适配器，以后可以接 Miniflux。样式开放分三层：变量、CSS 片段、主题包；脚本先做声明式规则，再做 JS 钩子，不选 Lua。

## 目录

- [选型依据](#选型依据)
- [对比总表](#对比总表)
- [rea 能分析和不能分析的](#rea-能分析和不能分析的)
- [逐个阅读器的机制](#逐个阅读器的机制)
  - [Folo](#folo)
  - [Fluent Reader](#fluent-reader)
  - [NetNewsWire](#netnewswire)
  - [Miniflux](#miniflux)
  - [FreshRSS](#freshrss)
  - [Inoreader 与 Feedly](#inoreader-与-feedly)
  - [Readwise Reader](#readwise-reader)
  - [Reeder](#reeder)
- [推荐架构](#推荐架构)
- [排序后的建议](#排序后的建议)
- [来源](#来源)

## 选型依据

按架构分五类各取代表，保证机制互不重复；每个读者标明证据来自哪里：`[源码]` 开源仓库只读克隆，`[rea]` rea 工具输出，`[包内]` 公开发布包里的文件，`[文档]` 官方文档或帮助页，`[strings]` 本机 strings 命令。

| 架构类别 | 代表 | 为什么选它 |
|---|---|---|
| 云 SaaS | Feedly、Inoreader、Readwise Reader | 三种不同取向：纯 API、规则自动化加自定义 CSS、稍后读加查询语法 |
| 自托管服务器 | Miniflux、FreshRSS | Go 单二进制加 PostgreSQL，对比 PHP 加扩展钩子加用户 CSS/JS；都是 Dokploy 可部署的候选后端 |
| 原生客户端 | NetNewsWire、Reeder | 不需要代理，直接抓源站；NetNewsWire 有主题包格式，Reeder 用 iCloud 同步 |
| Electron / Web 客户端 | Folo、Fluent Reader | 和清流同属网页技术栈；Folo 本地优先加云后端，Fluent 纯客户端 |
| 同步 API 客户端 | Fluent Reader、NetNewsWire | 同一个界面可接 Fever、Feedbin、Google Reader、Miniflux 等多种后端，正好对应清流的适配器设想 |

## 对比总表

| 阅读器 | 架构类别 | 抓取发生在 | 本地存储 | 同步协议 | 证据 |
|---|---|---|---|---|---|
| Folo | Electron/Web/移动加闭源云后端 | 服务器（闭源） | wa-sqlite 加 IndexedDB | 自有 API `@follow-app/client-sdk` | 源码、包内、rea |
| Fluent Reader | Electron，同步 API 客户端 | 渲染进程直接 fetch | SQLite（drizzle） | Fever、Feedbin、Google Reader、Miniflux、Nextcloud | 源码、rea |
| NetNewsWire | 原生 Swift 客户端 | 本机（本地账户） | SQLite（ArticlesDatabase） | CloudKit、Feedbin、Feedly、Miniflux、NewsBlur、ReaderAPI | 源码、包内、strings |
| Miniflux | 自托管 Go 服务器 | 服务器 worker | PostgreSQL | 自有 `/v1` REST、Fever、Google Reader | 源码、rea、文档 |
| FreshRSS | 自托管 PHP 服务器 | 服务器（SimplePie 加 cron） | SQLite、MySQL、PostgreSQL | Google Reader、Fever | 源码 |
| Inoreader | 云 SaaS | 服务器，自适应调度 | 云端 | OAuth2，Google Reader 风格 | 文档 |
| Feedly | 云 SaaS | 服务器 | 云端 | OAuth2，`/v3/streams`、`/v3/markers` | 文档 |
| Readwise Reader | 云 SaaS | 服务器，约 5 分钟 | 云端 | `/api/v3/*`，Token，webhook | 文档 |
| Reeder | 原生客户端 | 客户端直接抓源站 | 本机加 iCloud（订阅、位置、标记） | iCloud | 官网（闭源，未分析） |

| 阅读器 | RSSHub / rsshub:// | 条件 GET 与调度 | 全文提取 | 主题与自定义 | 规则与脚本 |
|---|---|---|---|---|---|
| Folo | 原生支持：rsshub:// 原样存储，可登记自己的实例 | 服务端，未能确认 | 服务端，未能确认 | `customCSS` 只作用于文章区，带实时预览 | Actions 加 webhook，AI 自带 key 加 MCP |
| Fluent Reader | 无专用代码（源码里搜不到 rsshub） | 定时器轮询；源码里没有 ETag 处理 | mercury-parser | 只有系统、浅色、深色和字体 | 正则规则：已读、星标、隐藏、通知 |
| NetNewsWire | 无专用代码 | 有：If-None-Match、If-Modified-Since、304 | ArticleExtractor | `.nnwtheme` 主题包（CSS 加 HTML 模板） | ContentRules.json 拦截广告；无脚本 |
| Miniflux | 无专用代码，当普通 URL；有 RSS-Bridge 集成 | 有：ETag、Last-Modified、TTL、Cache-Control；两种调度器 | crawler 加 readability 加 scraper_rules | CSS 变量主题加自定义 CSS 加自定义 JS | rewrite、blocklist、keeplist、urlrewrite 规则语言 |
| FreshRSS | 无专用代码；可用 XPath 或 JSON 路径把网页变订阅 | 有（SimplePie）；WebSub 回调 `pshb.php` | XPath 抓取 | 十余个主题加 UserCSS 扩展 | 约 30 个扩展钩子加 UserJS |
| Inoreader | 未查 | 服务器自适应，支持 WebSub | 未查 | 自定义 CSS（Pro，存账号，safe_mode 恢复） | Rules（触发、条件、动作）加 Filters |
| Feedly | 未查 | 未查 | 未查 | 未查 | 未查 |
| Readwise Reader | OPML 导入，保存文章时自动发现 feed | 约 5 分钟，冷门源只在打开时刷新 | 保存页时清洗 HTML | 字体、字号、宽度、主题；专页未证实有自定义 CSS | Filtered Views 查询语法，Ghostreader 提示词 |
| Reeder | 未查 | 客户端抓取 | 未查 | 未查 | 关键词、媒体类型、源类型过滤 |

标「未查」的格子是没有取到可靠证据，不是没有这个功能。

## rea 能分析和不能分析的

| 对象 | rea 工具 | 结果 |
|---|---|---|
| Folo 和 Fluent 的整包 app.asar | analyze_javascript_application | 整包会超时（请求超时），没有结果；改成只选主进程文件后可用 |
| Fluent Reader 主进程和 preload | analyze_javascript_application，限定 source_paths | 成功：153 个模块，504 条发现，preload 有 3 个 IPC 通道；596 个动态调用无法解析，覆盖只是部分 |
| Folo 主进程 329KB 的块 | analyze_javascript_application | 成功但信息很少：35 条发现，0 个 IPC；主逻辑在 5.5MB 的块里，没分析 |
| Folo 渲染端 5.4MB 压缩块 | analyze_javascript_application | 两次超时（50 秒、55 秒），放弃；改用源码核对 |
| Folo 和 Fluent 的可执行文件 | inspect_electron_fuses | 成功。Folo 关闭了 RunAsNode、Node 调试参数，开启 ASAR 完整性；Fluent 的这些开关是默认值 |
| Miniflux 2.3.6 二进制 | inspect_go_binary | 成功：静态 Go 程序，依赖里有 lib/pq（PostgreSQL）、go-oidc、go-webauthn、prometheus、goquery、minify |
| NetNewsWire.app | audit_release_exposure、open_binary、inspect_macho | 基本不可用：审计只返回 unknown；Mach-O 检查要 macOS，反编译要 Ghidra 或 Hopper，本机没配，且是 universal Mach-O。改用包内文件、strings 和源码 |
| 任意网页（Feedly、Inoreader 等） | analyze_web_bundle、inspect_web_page | 需要浏览器调试端口，本机没有浏览器，没有运行；SaaS 只用官方文档 |
| FreshRSS、Reeder | 无合适目标 | PHP 源码直接阅读；Reeder 闭源，没有下载安装包 |

> **说明：** rea 对压缩过的大型 JS 包不太好用，最有价值的是 Electron 开关、Go 构建信息和包结构；机制本身大多靠源码和文档确认。

## 逐个阅读器的机制

### Folo

| | |
|---|---|
| 类别 | Electron、Web、移动端，本地优先，后端闭源 |
| 抓取 | 服务器抓取。客户端用 `@follow-app/client-sdk` 调 `api.folo.is`（`lib/api-client.ts`；渲染包里能搜到该域名）。Electron 里请求经 `ipcServices.auth.fetchWithAuth` 交给主进程发出。服务端未开源，ETag、WebSub、去重、全文都无法确认。[源码、包内] |
| 存储与同步 | 本地 `wa-sqlite` 加 IndexedDB 镜像（`packages/internal/database/src/db.desktop.ts`），drizzle 迁移；用自有 API 同步。[源码] |
| RSSHub | `rsshub://` 原样存成订阅地址（`SimpleDiscoverModal.tsx:51-56`、`subscription-column/index.tsx:292`）。用户可登记自己的 RSSHub 实例（`modules/rsshub/instance-url.ts`：只接受 http(s)，不含账号密码、query、fragment）。[源码] |
| 定制与规则 | `customCSS` 设置只注入文章区（`ArticleLayout.tsx:53-94`），弹窗里先预览后保存（`appearance.tsx:363-460`，`customCSSPreviewAtom`）。Actions 规则含 webhook（`packages/internal/store/src/modules/action`）。AI 支持自带 key 和 MCP。[源码] |
| rea 观察 | Linux 版 Folo 开启了 ASAR 完整性和只从 asar 加载，关闭了 RunAsNode 和调试参数；`GrantFileProtocolExtraPrivileges` 是开启的。[rea] |
| 可借鉴 | rsshub:// 不展开、在抓取时才解析，换实例不用改订阅；自定义 CSS 先预览后保存；Electron 版把请求放在主进程。 |

### Fluent Reader

| | |
|---|---|
| 类别 | Electron 桌面客户端，同时是多种同步服务的客户端 |
| 抓取 | 渲染进程直接 `fetch(url, {credentials:"omit"})`（`src/scripts/utils.ts:86`），按声明的字符集解码后交给 `rss-parser`。我在打包后的 `dist/electron.js` 里没搜到 webSecurity、onHeadersReceived 之类的 CORS 处理，所以它怎么绕过跨域，我没能确认。[源码、包内] |
| 刷新与缓存 | `setupAutoFetch`（`scripts/models/app.ts:320`）用 setTimeout 按分钟轮询，每个源有 `fetchFrequency`。源码里搜 etag、if-none-match 无结果，即没有条件 GET。[源码] |
| 存储与同步 | SQLite 加 drizzle（`src/db/schema.ts` 的 sources、items 表）。同步服务适配器：`scripts/models/services/{fever,feedbin,greader,miniflux,nextcloud}.ts`。[源码] |
| 规则与主题 | `ArticleRule`（`scripts/models/rule.ts`）：正则过滤加动作 Read、Star、Hide、Notify。主题只有 system、light、dark（`schema-types.ts:41`）。全文用 `@jocmp/mercury-parser`。支持 PAC 代理脚本（`main/settings.ts:83-117`）。[源码] |
| rea 观察 | 主进程 153 个模块、preload 里 3 个 IPC 通道，整体结构清晰但细节被动态调用遮住。Fuses 是默认值：RunAsNode、NodeCliInspect 开启，ASAR 完整性关闭。[rea] |
| 可借鉴 | 同步服务做成适配器目录；规则用「过滤器加动作」的小结构；PAC 式代理配置。 |

### NetNewsWire

| | |
|---|---|
| 类别 | 原生 Swift 客户端，开源 |
| 抓取 | 本机抓取，不存在跨域。条件 GET：`HTTPRequestHeader.ifNoneMatch / ifModifiedSince`（`Modules/RSWeb/.../HTTPRequestHeader.swift:19-20`）；`LocalAccountDelegate.swift:218` 保存 `HTTPConditionalGetInfo`；`LocalAccountRefresher.swift:268-285` 处理 304，注释说明有些服务器只要带任一条件头就回 304。[源码] |
| 刷新与解析 | `AccountRefreshTimer` 加 `RefreshInterval`（含手动）；解析器 RSParser，订阅发现 FeedFinder；全文 `ArticleExtractor`。[源码] |
| 去重 | 文章 ID 由 feedID 加 uniqueID（RSS 的 guid）算出：`Article.calculatedArticleID`。[源码] |
| 同步 | Account 下 LocalAccount、CloudKit、Feedbin、Feedly、Miniflux、NewsBlur、ReaderAPI 七种委托；包里还能搜到 Inoreader、BazQux 的登录提示文案。[源码、strings] |
| 主题包 | `*.nnwtheme` 是一个目录：`Info.plist`（Name、ThemeIdentifier、CreatorName、Version）、`stylesheet.css`、`template.html`。模板用 `[[title]]`、`[[body]]`、`[[feed_link]]` 这类占位符；样式里用 `:root` 变量（如 `--primary-accent-color`、`--article-title-color`）。`ArticleThemeDownloader` 下载 zip，并检查大小和 URL 协议。我实际打开了 Sepia 主题核对。[包内、源码] |
| 其他 | `ContentRules.json` 是屏蔽广告和统计域名的规则；RSSHub 没有专用支持。[包内] |
| rea 观察 | rea 打不开这个二进制，见上表；以上内容没有一条来自 rea。 |
| 可借鉴 | 主题包格式（元数据加 CSS 加模板加占位符）是清流主题包的最好范本。 |

### Miniflux

| | |
|---|---|
| 类别 | 自托管 Go 服务器，单个静态二进制加 PostgreSQL |
| 抓取 | 服务器 worker 并发抓取（`internal/worker`）。`request_builder.go:85` 的 `WithETag` 设置 If-None-Match；`response_handler.go:43-54` 读 Last-Modified、ETag；`reader/handler/handler.go:248、305-309` 用保存的 ETag，并按 TTL、Cache-Control、Expires 决定下次检查时间。[源码] |
| 调度 | `model/feed.go` 的 NextCheckAt：round_robin（默认）或 entry_frequency（按周更新量算间隔，夹在最小和最大值之间），再取 `max(interval, refreshDelay)`。默认 `POLLING_FREQUENCY` 60 分钟，`BATCH_SIZE` 100，解析错误上限 3。[源码] |
| 去重与全文 | `entry.Hash = SHA256(guid)`（`reader/rss/adapter.go:144`）。每个订阅可开 `crawler`，用 `readability` 或自定义 `scraper_rules`。[源码] |
| 规则语言 | 每个订阅有 scraper_rules、rewrite_rules、urlrewrite_rules（形如 `rewrite("正则"|"替换")`）、blocklist_rules、keeplist_rules，以及 cookie、user_agent、账号密码、fetch_via_proxy、disable_http2 等。[源码] |
| API | 原生 `/v1/*`（`internal/api/api.go`：feeds、entries、categories、import、export、discover、refresh），用 `X-Auth-Token` API Key；另外有 Fever、Google Reader 兼容层。[源码、文档] |
| 主题与定制 | `ui/static/css/{light,dark,system,...}.css` 用 CSS 变量（如 `--body-color`）；用户设置里有自定义 CSS（`user.Stylesheet`）和自定义 JS（`custom_js`）。[源码] |
| RSSHub 与 WebSub | 没有专用代码，RSSHub 当普通 URL 订阅；有 RSS-Bridge 集成。源码里搜不到 WebSub。集成目录有 30 个左右（wallabag、readwise、notion、webhook、ntfy、telegram 等）。[源码] |
| rea 观察 | `inspect_go_binary`：构建于提交 `a5ff7e7`，CGO 关闭，依赖含 lib/pq、go-oidc、go-webauthn、prometheus。[rea] |
| 可借鉴 | NextCheckAt 的间隔公式、ETag 与 TTL 的组合、规则 DSL、API Key 认证；它也是清流阶段 2 最现成的后端。 |

### FreshRSS

| | |
|---|---|
| 类别 | 自托管 PHP 服务器，SQLite、MySQL、PostgreSQL 任选 |
| 抓取 | 服务器端 SimplePie（`app/Models/SimplePieCustom.php`、`SimplePieFetch.php`），由 cron 触发 `app/actualize_script.php`。条件 GET 在 SimplePie 里（`lib/simplepie/simplepie/src/SimplePie.php:2080` 用缓存的 etag 设 if-none-match）。[源码] |
| WebSub | `p/api/pshb.php` 是 PubSubHubbub 回调，服务器可被动收推送。[源码] |
| 把网页变订阅 | `Feed.php` 里有 KIND_RSS、KIND_HTML_XPATH、KIND_XML_XPATH、KIND_JSON_XPATH、KIND_JSONFEED、KIND_JSON_DOTNOTATION 等，可以用 XPath 或 JSON 路径抓没有 feed 的网站。[源码] |
| API | `p/api/greader.php`、`p/api/fever.php`。[源码] |
| 扩展与主题 | `lib/Minz/HookType.php` 约 30 个钩子（entry_before_insert、entry_before_display、feed_before_actualize、simplepie_before_init、nav_menu、js_vars 等）；自带 UserCSS、UserJS 扩展；`p/themes/` 有 Origine、Nord、Dark、Flat、Mapco、Swage 等十余个主题。[源码] |
| 可借鉴 | 钩子的命名和签名（返回修改后的对象或 null 表示丢弃）可以直接当清流 JS 钩子的设计；UserCSS 和 UserJS 做成独立可开关的扩展。 |

### Inoreader 与 Feedly

| | |
|---|---|
| Inoreader 调度 | 服务器按近 30 天发文量自适应：繁忙源最短 30 分钟，静默源每日或每周；Pro 可加速 100 个源到 10 分钟；支持 WebSub 的源显示 Real-time。[文档] |
| Inoreader 自动化 | Rules 有触发、条件、动作三段，动作含标签、webhook、翻译、摘要，规则可链式；Filters 负责去重、保留或删除。执行顺序：去重、内容过滤、规则。Pro 含 30 条规则、50 个过滤器。[文档] |
| Inoreader 自定义 CSS | Preferences 的 Power user settings 里勾选后保存，样式存在账号上，HTML 标签会被去掉，页面坏了可打开 `?safe_mode=1` 临时不加载。仅 Pro 网页端。[文档] |
| Feedly API | OAuth2：`GET /v3/auth/auth`、`POST /v3/auth/token`，Bearer 令牌。`GET /v3/streams/:streamId/contents\|ids` 用 continuation 分页，单次最多 250 条；feed 和分类按 crawled 时间排序。`/v3/markers` 记录已读，`/v3/markers/reads` 用来同步本地缓存；超过 31 天的条目自动已读。[文档] |
| 说明 | Feedly 开发者站的介绍页抓取返回 500，上面的内容来自其 Streams、Markers、授权示例三页。Inoreader 的 API 页只取到目录，细节没查。 |
| 可借鉴 | 规则和过滤分开且顺序固定；自定义 CSS 要有 safe_mode 兜底；游标分页和 markers 的增量同步思路。 |

### Readwise Reader

| | |
|---|---|
| 类别 | 云 SaaS，稍后读加 RSS |
| API | `POST /api/v3/save/`（url、html、should_clean_html、location：new、later、archive、feed，category：article、rss、pdf 等，tags、notes），另有列表、更新、删除、Tag 列表；`Authorization: Token`，限流约每分钟 20 次，支持 webhook。[文档] |
| RSS | 约 5 分钟检查一次，订阅人少的源只在打开应用时刷新；支持 OPML 上传；保存文章时自动发现该站点的 feed 并显示订阅按钮。[文档] |
| 组织方式 | 没有文件夹，用 Filtered Views：`tag:news AND published__after:"1 week ago"`，支持 AND、OR、括号，参数有 tag、domain、category、rss_source、feed:true 等。[文档] |
| Ghostreader | 提示词可编辑，用 `{{ document.title }}` 这类变量加管道子程序（类似 Jinja2）；Feed 里的文章要自动摘要需自带 OpenAI key。[文档] |
| 可借鉴 | 智能文件夹用一条可保存的查询语法表示，比文件夹层级更灵活。 |

### Reeder

| | |
|---|---|
| 类别 | 原生 iOS、macOS 客户端，闭源 |
| 机制 | 内容由客户端直接从源站抓取；iCloud 只同步订阅、时间线位置、被标记的条目（链接、收藏、书签、稍后读）。去掉了未读数，改为同步「读到哪里」。任何标签可发布成公开 JSON Feed。[官网] |
| 过滤 | 按关键词、媒体类型、源类型建自定义时间线。[官网] |
| 限制 | 闭源，我没有下载安装包，所以没有二进制证据。 |
| 可借鉴 | 同步「时间线位置」比同步每篇已读更轻；标签发布成 JSON Feed 是个讨喜的小功能。 |

## 推荐架构

阶段 1 只要前端加 Worker，阶段 2 才按需接 Miniflux。下图实线是阶段 1，虚线是可选部分。

```mermaid
flowchart LR
  U[浏览器: 清流前端\n界面 + IndexedDB + 主题引擎] -->|rsshub:// 直接改写| R[RSSHub\nrsshub.example.com / Dokploy]
  U -->|普通订阅源 URL + Token| W[Cloudflare Worker 薄代理\n校验 / 缓存 / 条件GET / 限流]
  W -->|ACCESS_KEY 只在这里| R
  W -->|If-None-Match / If-Modified-Since| F[外部订阅源]
  W -.->|按需: 全文提取| W
  U -.->|阶段2 可选: 适配器| M[Miniflux on Dokploy\n抓取 / 去重 / 调度 / 同步 API]
  M --> F
  M --> R
  T[主题层 1 变量 / 2 CSS 片段 / 3 主题包] --> U
  S[规则 / JS 钩子 沙箱] --> U
```

RSSHub 官方配置里默认拒绝跨域，可用 `ALLOW_ORIGIN` 放开，也可用 `ACCESS_KEY` 加访问控制（[docs.rsshub.app/deploy/config](https://docs.rsshub.app/deploy/config)）。你自己的实例所以有两个选择：让 Worker 统一代理，或者放开你的阅读器域名直连。我建议先统一走 Worker，key 就不用进浏览器。

> 文中的 RSSHub 实例主机名使用占位地址 `rsshub.example.com`，没有附带密钥或查询参数。实际部署时在设置里换成自己的实例。

## 排序后的建议

1. rsshub:// 原样存储，抓取时才改写成 rsshub.example.com，实例地址放在设置里（借鉴 Folo）。清流现在是在前端内存里放 ACCESS_KEY，改成放进 Worker 的密钥，前端只带自己的访问令牌。
2. Worker 做成薄代理：校验目标地址（拒绝内网地址）、限制响应大小和超时、转发 If-None-Match 和 If-Modified-Since 并把 304 原样回给前端、按 Cache-Control 和 Expires 缓存（借鉴 Miniflux、NetNewsWire）。免费额度和限制落地时要再核对官方说明，我没有查。
3. 样式开放三层：1 CSS 变量，设置里给滑块和取色器；2 CSS 片段，像 Obsidian 的 snippets 可逐个开关，界面各块给稳定的类名和 data 属性；3 主题包，一个目录或 zip 放元数据、变量、CSS、阅读区模板（借鉴 NetNewsWire 的 .nnwtheme）。再加预览后保存（Folo）和 safe_mode 兜底（Inoreader）。
4. 本地优先存储：IndexedDB 或 wa-sqlite；文章去重键用 feedID 加 guid（缺 guid 就用链接）的哈希（借鉴 Miniflux、NetNewsWire）。
5. 同步后端做适配器接口：本地模式、Miniflux API（X-Auth-Token）为先，Fever 和 Google Reader 以后再说（借鉴 Fluent Reader 的 services 目录和 NetNewsWire 的 Account 委托）。
6. 规则先做声明式：条件加动作的小结构，执行顺序固定为去重、过滤、规则（借鉴 Fluent Reader 和 Inoreader），订阅级别可选择改写和屏蔽（借鉴 Miniflux）。
7. 脚本不选 Lua：这批阅读器里没有一个用 Lua，扩展都是 JS 或 PHP 钩子加 CSS。想做就做 JS 钩子，名字和签名参考 FreshRSS 的 entry_before_display 这类，放进沙箱里运行。如果你坚持要 Lua，浏览器里有 Lua 虚拟机的实现可选，但我没有评测过。
8. 全文提取放在 Worker 里按需触发，由用户点按钮，不自动对所有文章做（借鉴 Miniflux 的 crawler 开关）。
9. 刷新策略：打开应用和手动刷新时拉取，间隔按近期发文量调整（借鉴 Miniflux 的 entry_frequency）；真正的后台刷新要等阶段 2 的服务器。WebSub 需要服务器接回调，放到阶段 2 之后。
10. 小功能：命令面板（Folo）、保存的查询语法做智能文件夹（Readwise Reader）、同步阅读位置代替未读数（Reeder）。

> **安全提醒：** 自定义 CSS 和主题包都来自用户，要限制大小和 URL 协议（NetNewsWire 的下载器有这类检查），文章正文要先清洗再显示；Inoreader 保存 CSS 时会去掉 HTML 标签，可以照做。

## 来源

- [Folo](https://github.com/RSSNext/Folo) — 源码 7107b7f
- [Fluent Reader](https://github.com/yang991178/fluent-reader) — 源码 5912070
- [NetNewsWire](https://github.com/Ranchero-Software/NetNewsWire) — 源码 4396475，发布包 7.3.1
- [Miniflux](https://github.com/miniflux/v2) — 源码 a5ff7e7，发布包 2.3.6
- [Miniflux API 文档](https://miniflux.app/docs/api.html)
- [FreshRSS](https://github.com/FreshRSS/FreshRSS) — 源码 ad9904a
- [RSSHub 配置文档](https://docs.rsshub.app/deploy/config)
- [Feedly Streams API](https://developers.feedly.com/reference/streams-api)
- [Inoreader 自定义 CSS](https://www.inoreader.com/help/pro/custom-css/can-i-customize-the-interface-with-my-own-css)
- [Inoreader 刷新频率](https://www.inoreader.com/help/pro/boosted-feeds/how-often-are-feeds-refreshed-by-default)
- [Inoreader 规则与过滤](https://www.inoreader.com/help/pro/filters/what-is-the-difference-between-a-rule-and-a-filter)
- [Readwise Reader API](https://readwise.io/reader_api)
- [Reader 的 Feed 说明](https://docs.readwise.io/reader/docs/faqs/feed)
- [Reeder](https://reederapp.com/)

原始笔记在 [`NOTES.md`](NOTES.md)。下载的发布包和浅克隆源码当时在工作目录里，**没有打进本仓库**，也没有运行过任何下载来的程序。
