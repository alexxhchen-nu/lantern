# RSS 阅读器机制调研 — 原始笔记
日期: 2026-12-01 (America/Chicago). 方法: 只做静态分析, 不运行任何下载来的程序, 不登录, 不绕过授权/付费。
证据标签: [rea]=rea MCP 工具输出; [src]=GitHub 源码(只读克隆, 浅克隆); [doc]=官方文档/帮助页; [strings]=本机 `strings`/文件浏览(非 rea); [bundle]=公开发布包内文件

## 下载物 (/workspace/rss-research/dl, x/)
- Folo 1.18.0 linux .deb + render-asset.tar.gz (公开 GitHub release desktop/v1.18.0) -> x/folo-deb, x/folo-app (asar 解包 108MB), x/folo-render (Web 渲染产物)
- Fluent Reader 1.3.2 Unpacked zip -> x/fluent, x/fluent-app (asar 解包)
- NetNewsWire 7.3.1 (mac-7.3.1 release zip) -> x/nnw/NetNewsWire.app
- Miniflux 2.3.6 linux-amd64 二进制 (dl/miniflux-linux-amd64, 未运行)
- 源码浅克隆: src-Folo (7107b7f), src-fluent-reader (5912070), src-NetNewsWire (4396475), src-miniflux (a5ff7e7), src-FreshRSS (ad9904a)

## rea 做了什么 / 没做成什么
| 调用 | 对象 | 结果 |
|---|---|---|
| analyze_javascript_application (整包 asar) | Folo app.asar (104MB), Fluent app.asar | MCP 请求超时 (-32001), 无结果 |
| analyze_javascript_application (限定 source_paths) | Fluent dist/electron.js + preload.js (解包目录) | 成功: 215 文件清单, 2 个源文件解析, 153 modules, 504 findings, preload 里 3 个 ipc-channel + 1 个 ipc-handler; 596 个动态调用保持 unknown, 覆盖 partial |
| analyze_javascript_application | Folo dist/main/index-CQ-jbAfA.js (329KB) | 成功但信息很少: 1 文件, 35 findings, 0 IPC (真正的主进程逻辑在 5.5MB index.js, 未分析) |
| analyze_javascript_application | Folo 渲染端 main-CZVGHGw0.js (5.4MB 压缩包) | analysis_timeout 50s/55s 两次 provider_timeout, 放弃 |
| inspect_electron_fuses | Folo ELF / Fluent PE | 成功 (见下) |
| inspect_go_binary | miniflux-linux-amd64 | 成功: Go 版本/模块/依赖/构建参数 |
| audit_release_exposure | NetNewsWire.app | 返回 12 项 unknown + 3 项 not_assessed (对原生 App 基本没信息) |
| open_binary 成功, 但 inspect_macho / binary_overview 失败 | NetNewsWire Mach-O (universal) | 需要 macOS 原生工具 / Ghidra(GHIDRA_INSTALL_DIR 未配置, 且 Ghidra v1 不支持 universal Mach-O) / Hopper / IDA / Kuna 均不可用 |
| analyze_web_bundle / inspect_web_page | 公开网页 | 需要 CDP endpoint (浏览器调试端口); 本机没有浏览器 -> 未运行 |
| FreshRSS (PHP), Feedly/Inoreader/Readwise Reader/Reeder (云/闭源) | - | rea 无合适目标; 用源码/官方文档 |

### rea 事实
- Folo fuses (ELF, Folo 1.18.0): RunAsNode=off, CookieEncryption=off, NodeOptionsEnv=off, NodeCliInspect=off, AsarIntegrity=on, OnlyLoadAppFromAsar=on, GrantFileProtocolExtraPrivileges=on, WasmTrapHandlers=on. 
- Fluent fuses (PE, 1.3.2): RunAsNode=on, NodeOptionsEnv=on, NodeCliInspect=on, AsarIntegrity=off, OnlyLoadAppFromAsar=off, FileProtocolExtraPrivileges=on. (对自研 Electron 的启示: 打包时关掉 RunAsNode 等)
- Miniflux 2.3.6 binary build info [rea inspect_go_binary]: module miniflux.app/v2, go1.27.4 (rea 原样报告), CGO_ENABLED=0, vcs.revision a5ff7e7430ac37b1586fc1497ce640cf74ac258c, 依赖: goquery, brotli, go-oidc, go-webauthn, golang-jwt, lib/pq (PostgreSQL), prometheus client_golang, tdewolff/minify, golang.org/x/net/image/text, protobuf 等 -> 单个静态 Go 二进制 + PostgreSQL。
- Fluent Reader dist/ 目录结构 [rea inventory + bundle]: electron.js(主进程), preload.js, index.js(渲染), article/mercury.web.js (全文解析), drizzle/*.sql (SQLite 迁移), styles/。
- NNW .app 结构 [bundle]: Frameworks = Account, Articles, ArticlesDatabase, FeedFinder, HTMLMetadata, RSParser, RSWeb, RSDatabase, SyncDatabase, Secrets, Sparkle...; Resources 有 *.nnwtheme x10, ContentRules.json, DefaultFeeds.opml, AccountsAddCloudKit/Feedbin/NewsBlur/ReaderAPI .nib
- NNW strings [strings, 非 rea]: "Sign in to your Feedbin/Inoreader/BazQux/NewsBlur account", "Waiting for access to Feedly", CloudKit* 类/文件名 (CloudKitStats*)

## Folo [src + bundle + rea]
- 抓取: 服务器端。客户端 SDK `@follow-app/client-sdk` (apps/desktop/layer/renderer/src/lib/api-client.ts), VITE_API_URL -> api.folo.is; 渲染产物里出现 api.folo.is / app.folo.is / rsshub.app (grep main-CZVGHGw0.js)。服务端代码未开源 -> 抓取调度/ETag/WebSub 无法确认。
- Electron 里 API 请求经 IPC 交给主进程: api-client.ts `ipcServices.auth.fetchWithAuth` (处理 cookie/认证; 注释说明 204 空 body 的坑) -> 同时避开浏览器 CORS/cookie 限制。
- 本地存储: wa-sqlite + IndexedDB 镜像 VFS + drizzle-orm (packages/internal/database/src/db.desktop.ts), 迁移在 drizzle/migrations; 移动端 db.rn.ts。-> 本地优先, 与服务器同步。
- RSSHub: 订阅框预设 `rsshub://github/issue/follow/follow` (modules/subscription-column/SimpleDiscoverModal.tsx:51-56); feed.url 以 rsshub:// 存储 (subscription-column/index.tsx:292, settings/tabs/feeds.tsx:89); cmdn.tsx:22 feedUrlProtocols = http:, https:, rsshub:; modules/rsshub/instance-url.ts: 用户可注册自己的 RSSHub 实例 (http(s), 无账号密码/query/fragment, 服务器校验), "Routes are fetched by absolute path"。
- 定制: customCSS 设置 (packages/internal/shared/src/settings/interface.ts:75; ArticleLayout.tsx:53-94 把 customCSS 注入文章区 <style>, 有预览 atom customCSSPreviewAtom; settings/tabs/appearance.tsx:363-460 CustomCSS 弹窗, 先预览再保存)。仅作用于文章内容区。
- 规则: packages/internal/store/src/modules/action (rule.result.webhooks 等) = 订阅/文章 "Actions": 重写/屏蔽/摘要/webhook。AI: BYOK + MCP (settings/tabs/ai/byok, mcp)。
- UX: 多视图(文章/社交/图片/视频/音频/通知), AI 摘要/翻译, 命令面板 (modules/panel/cmdn.tsx), 自定义工具栏 (modules/customize-toolbar)。

## Fluent Reader [src + rea + bundle]
- 抓取: 渲染进程直接 `fetch(url,{credentials:"omit"})` (src/scripts/utils.ts:86 parseRSS), 解码 charset 后交给 rss-parser (utils.ts:5, 46-77)。主进程里没找到 webSecurity / onHeadersReceived / commandLine 开关 (grep 打包的 dist/electron.js 无结果) -> 未能确认它如何处理 CORS, 不下结论。
- 刷新: setupAutoFetch (scripts/models/app.ts:320-335) setTimeout(interval 分钟), 每源 fetchFrequency(分钟) (source.ts:53); 没有 ETag/条件 GET (grep -i etag|if-none-match|if-modified 在 src 里无结果)。
- 存储: SQLite + drizzle (src/db/schema.ts: sources / items 表; 迁移在 dist/drizzle), 旧版 lovefield。
- 同步服务: scripts/models/services/{fever,feedbin,greader,miniflux,nextcloud}.ts; UI settings/services/{greader,inoreader,...}.tsx
- 全文: @jocmp/mercury-parser, dist/article/mercury.web.js。
- 规则: scripts/models/rule.ts: ArticleRule = 正则过滤(FeedFilter)+动作 Read/Star/Hide/Notify。
- 主题: ThemeSettings = system/light/dark (schema-types.ts:41); 字体可选 (main fontlist); 没找到自定义 CSS 入口 (grep -i customcss 无结果)。
- 代理: PAC 脚本 (main/settings.ts:83-117 setProxy)。

## NetNewsWire [src + bundle + strings]
- 抓取: 本地账户在客户端抓取, 原生 URLSession 无 CORS。条件 GET: RSWeb HTTPRequestHeader.ifNoneMatch/ifModifiedSince (Modules/RSWeb/.../HTTPRequestHeader.swift:19-20); LocalAccountDelegate.swift:218 保存 HTTPConditionalGetInfo; LocalAccountRefresher.swift:187,200,268,285 处理 304 (注释: 部分服务器只要带了任一条件头就回 304)。
- 刷新: Shared/Timer/AccountRefreshTimer.swift + RefreshInterval.swift (含 manually)。
- 解析: RSParser (RSS/Atom/JSON Feed/RSS-in-JSON), FeedFinder (自动发现), HTMLMetadata。全文: Shared/Article Extractor/ArticleExtractor.swift。
- 去重/标识: Article.uniqueID(RSS guid) + calculatedArticleID(feedID, uniqueID) (Modules/Articles/Sources/Articles/Article.swift:18,56)。
- 存储: ArticlesDatabase (SQLite, RSDatabase), SyncDatabase。
- 同步: Account/{LocalAccount,CloudKit,Feedbin,Feedly,Miniflux,NewsBlur,ReaderAPI} -> iCloud(CloudKit), Feedbin API, Feedly Cloud, Miniflux API, NewsBlur, Google Reader API (BazQux/Inoreader/FreshRSS 等)。
- 主题: *.nnwtheme = 目录 {Info.plist(Name, ThemeIdentifier, CreatorName, Version), stylesheet.css, template.html (+template7.3.html)}。template 用 [[title]] [[body]] [[feed_link]] 等占位符, CSS 用 :root 变量 (--primary-accent-color, --article-title-color ...) (Sepia.nnwtheme 实读)。ArticleThemeDownloader (Shared/ArticleStyles) 下载 zip 主题, 有 tooLarge/unsupportedURLScheme 检查。
- 内容拦截: Resources/ContentRules.json (WebKit content blocker 规则: googlesyndication/doubleclick/...)。
- RSSHub: 无专门支持; 当普通 http 订阅 (没找到 rsshub 字符串)。

## Miniflux [src + rea + doc]
- 抓取: 服务器端 Go。条件 GET: reader/fetcher/request_builder.go:85 WithETag -> If-None-Match; response_handler.go:43-54 读 Last-Modified/ETag (Expires=="0" 时忽略); handler.go:248 用 originalFeed.EtagHeader; handler.go:305-309 用 TTL/Cache-Control/Expires 决定下次检查; model/feed.go:125-150 计算 NextCheckAt: 调度器 round_robin(默认)或 entry_frequency (周更新数 -> 间隔, 夹在 min/max), interval = max(interval, refreshDelay)。config/options.go: POLLING_FREQUENCY 默认 60 分钟, BATCH_SIZE 100, POLLING_PARSING_ERROR_LIMIT 3, POLLING_LIMIT_PER_HOST 0。worker/pool.go 并发抓取。
- 去重: entry.Hash = SHA256(guid/id) (reader/rss/adapter.go:144, atom_10_adapter.go:173)。
- 全文: feed.crawler=true -> reader/readability + reader/scraper (scraper_rules 自定义 CSS 选择器)。
- 规则 DSL (model/feed.go:160-172): scraper_rules, rewrite_rules (reader/rewrite/*: add_image_title, add_youtube_video, ... ), urlrewrite_rules rewrite("regex"|"repl"), blocklist_rules/keeplist_rules, block_filter_entry_rules/keep_filter_entry_rules; 每源 cookie/user_agent/username/password/fetch_via_proxy/disable_http2/ignore_http_cache。
- API: 原生 /v1/* REST (internal/api/api.go: users/categories/feeds/entries/import/export/discover/refresh), 认证 X-Auth-Token API key (文档 miniflux.app/docs/api.html); 另有 Fever (internal/fever) 和 Google Reader (internal/googlereader) 兼容层。
- 主题/定制: ui/static/css/{light,dark,system,sans_serif,serif,common}.css 用 --body-color 这类 CSS 变量 (light.css :root); 用户设置里 CustomCSS(user.Stylesheet) 和 CustomJS(model/user.go:23 custom_js)。
- WebSub: 没有 (grep websub/pubsubhubbub 在 internal 里无结果)。
- 集成: internal/integration/* (wallabag, readwise, notion, webhook, rssbridge, ntfy, telegram, matrix, ... ~30 个)。RSSHub: 无专门代码 (rsshub 只在 reader/json/json.go 出现一次, 与功能无关), 当普通 URL 订阅。
- 部署: 单个静态 Go 二进制 (rea: CGO_ENABLED=0) + PostgreSQL。

## FreshRSS [src]
- PHP; 数据库 SQLite/MySQL/PostgreSQL (app/Models/*DAOSQLite/PGSQL)。
- 抓取: 服务器端 SimplePie (app/Models/SimplePieCustom.php, SimplePieFetch.php); 条件 GET 由 SimplePie 实现 (lib/simplepie/simplepie/src/SimplePie.php:2080 用缓存的 etag 设置 if-none-match); cron 触发 app/actualize_script.php。
- WebSub: p/api/pshb.php (PubSubHubbub 回调)。
- 非 RSS 源抓取: Feed.php 常量 KIND_RSS, KIND_RSS_FORCED, KIND_HTML_XPATH, KIND_XML_XPATH, KIND_JSON_XPATH, KIND_JSONFEED, KIND_JSON_DOTNOTATION, KIND_HTML_XPATH_JSON_DOTNOTATION -> 用 XPath / JSON 点路径把网页变成订阅。
- API: p/api/greader.php, p/api/fever.php (+ docs/en/developers/06_GoogleReader_API.md, 06_Fever_API.md)。
- 扩展: lib/Minz/HookType.php 约 30 个钩子 (entry_before_insert, entry_before_display, feed_before_actualize, simplepie_before_init, nav_menu, js_vars ...); 自带 UserCSS / UserJS 扩展 (lib/core-extensions)。
- 主题: p/themes/{Origine, Nord, Dark, Flat, Mapco, Swage, Ansum, Pafat, ...} + base-theme; 布局类 theme_<name>; 
- 过滤: app/Models/FilterAction*.php, 搜索语法 BooleanSearch.php。

## Feedly [doc]
- 云服务。OAuth2 授权码 (GET /v3/auth/auth, POST /v3/auth/token, scope https://cloud.feedly.com/subscriptions), Bearer token。 /v3/streams/:streamId/contents|ids (continuation 分页, count<=250, 订阅/分类/tag 流; feed/category 按 crawled 时间排序), /v3/markers (markAsRead, counts, reads: 同步本地缓存), 31 天以上条目自动已读; Streams API 提供 similar/duplicates 字段 (pro+)。 [developers.feedly.com/reference/streams-api, markers-api, authorization-example]
- 注: developers.feedly.com/reference/introduction 抓取 500; 其余页面经搜索摘要获得。

## Inoreader [doc]
- 云服务, API 为 Google Reader 风格 (Stream IDs, Item IDs, OAuth2) [inoreader.com/developers]; API 需 Pro。
- 抓取调度由服务器按 30 天发文量自适应: 繁忙源最短 30 分钟, 静默源每日/每周; Pro 用户 boost 源 10 分钟; 支持 WebSub 的源显示 Real-time [help/pro/boosted-feeds/how-often-are-feeds-refreshed-by-default]。
- 规则(Rules: 触发-条件-动作, 30 条, 可链式, 可 webhook/翻译/摘要) 与 过滤(Filters: 去重/保留/删除) 分离, 顺序: 去重 -> 内容过滤 -> 规则 [help/pro/filters/what-is-the-difference-between-a-rule-and-a-filter]。
- Custom CSS: 设置 > Power user settings, 存在账号上, HTML 标签被剥离, ?safe_mode=1 恢复, 仅 Pro 网页端 [help/pro/custom-css/...]。

## Readwise Reader [doc]
- 云服务 (SaaS)。Reader API: POST /api/v3/save/ (url, html, should_clean_html, location new/later/archive/feed, category article/email/rss/pdf/epub/tweet/video, tags, notes), 列表/更新/删除、Tag LIST; Authorization: Token; 限流 20/分钟/令牌 (部分端点另有限制); webhooks [readwise.io/reader_api]。
- RSS: "Feed" 每约 5 分钟检查, 订阅少的源只在打开应用时刷新; 支持 OPML 上传、保存文章时自动发现 feed 并显示 Subscribe 按钮 [docs.readwise.io/reader/docs/faqs/feed]。
- 组织: "Filtered Views" 查询语法 (tag:news AND published__after:"1 week ago"; rss_source, feed:true, domain:, category:) [docs.readwise.io/reader/guides/filtering/syntax-guide]。
- Ghostreader: 可编辑 prompt, 变量+管道子程序 (Jinja2 风格 {{ document.title }} | num_tokens); feed 项目自动摘要需自带 OpenAI key [docs.readwise.io/reader/docs/faqs/ghostreader]。
- 自定义 CSS: 搜索摘要称 Reader 没有内置自定义 CSS, 只有字体/字号/行距/宽度/主题 (来自 llms.txt 摘要, 未在专门页面核实)。

## Reeder (新版) [doc: reederapp.com]
- 原生 iOS/macOS 客户端, 内容直接从源站抓取; iCloud 只同步订阅、时间线位置、已标记条目(Links/Favorites/Bookmarks/Later); 去掉未读数, 同步"时间线位置"; 统一时间线(RSS/视频/播客/社交); 过滤器(关键词/媒体类型/源类型); 任何标签可发布成公开 JSON Feed [reederapp.com]。无公开源码, 无法静态分析 (未下载安装包)。

## RSSHub 实例 [doc docs.rsshub.app/deploy/config]
- ALLOW_ORIGIN 默认拒绝 CORS (可设 * 或域名); ACCESS_KEY 全局访问控制 (healthz 也需要 key); CACHE_TYPE memory|redis, CACHE_EXPIRE 默认 300 秒; PROXY_URI; REQUEST_TIMEOUT 3000ms。-> 自建 RSSHub 可以让浏览器直接读(设 ALLOW_ORIGIN 为阅读器域名), 不必经过代理。
