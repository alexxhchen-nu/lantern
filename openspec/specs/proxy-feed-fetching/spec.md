# proxy-feed-fetching Specification

## Purpose

定义 `apps/proxy` 受 Bearer 鉴权保护的 `GET /api/fetch` 抓源端点、SSRF 与重定向防护、条件 GET/304 透传、RSSHub 密钥隔离与单客户端限流行为。Defines the authenticated `GET /api/fetch` proxy endpoint, SSRF and redirect protections, conditional GET/304 passthrough, RSSHub key isolation, and per-client rate limiting in `apps/proxy`.

## Requirements

### Requirement: Authenticated /api/fetch feed proxy endpoint
薄代理服务 `apps/proxy` MUST 暴露受 Bearer 令牌保护的 `GET /api/fetch?url=<encoded>` 接口，校验目标 URL 合法性后代为抓取订阅内容，并透传原始响应状态、字节流、`Content-Type`、`ETag` 与 `Last-Modified` 响应头。

The thin proxy `apps/proxy` SHALL expose a Bearer-protected `GET /api/fetch?url=<encoded>` endpoint that validates the target URL, fetches the upstream feed, and forwards raw bytes along with `Content-Type`, `ETag`, and `Last-Modified` headers.

#### Scenario: Valid request returns upstream feed bytes and cache headers
- **GIVEN** 客户端携带有效的 `Authorization: Bearer <token>` 请求 `GET /api/fetch?url=https%3A%2F%2Fexample.com%2Ffeed.xml`
- **WHEN** 上游返回 HTTP 200 及 RSS 字节流与 `ETag`
- **THEN** 代理返回 HTTP 200、原始响应字节流及透传的 `Content-Type`、`ETag` 和 `Last-Modified` 头

#### Scenario: Missing or malformed target url returns HTTP 400
- **WHEN** 已鉴权客户端请求 `GET /api/fetch` 但缺少 `url` 参数或传入非 `http`/`https` 地址
- **THEN** 代理返回 HTTP 400 JSON 错误

### Requirement: SSRF protection and safe redirect following
`/api/fetch` MUST 仅允许 `http:`/`https:` 协议，拦截回环、私有、链路本地与 `.local`/`.internal` 地址，逐跳复检 3xx 重定向（最多 5 跳），并限制抓取超时与 5 MiB 响应体上限。

`/api/fetch` SHALL permit only `http:`/`https:` URLs, block loopback/private/link-local/`.local`/`.internal` targets, re-validate every redirect hop (max 5), and enforce timeouts plus a 5 MiB body cap.

#### Scenario: Direct request to private or metadata IP is blocked with HTTP 403
- **WHEN** 已鉴权客户端请求抓取 `http://127.0.0.1:8787/secret`、`http://169.254.169.254/latest/meta-data` 或 `http://192.168.1.1/feed`
- **THEN** 代理拒绝发起上游请求并返回 HTTP 403 JSON 错误

#### Scenario: Redirect from public URL to private network is blocked
- **GIVEN** 一个公网 URL 返回 `302 Found` 并指向 `Location: http://127.0.0.1/internal`
- **WHEN** `/api/fetch` 跟随该重定向
- **THEN** 代理在跳转前拦截该内网目标并返回 HTTP 403 JSON 错误

### Requirement: Conditional GET forwarding and 304 passthrough
`/api/fetch` MUST 将客户端传入的 `If-None-Match` 与 `If-Modified-Since` 请求头转发至上游；当上游返回 HTTP 304 Not Modified 时 MUST 原样返回 HTTP 304 与最新缓存校验头，不返回响应体。

`/api/fetch` SHALL forward incoming `If-None-Match` and `If-Modified-Since` headers upstream and return HTTP 304 with updated cache headers and an empty body when upstream responds with 304 Not Modified.

#### Scenario: Matching ETag triggers HTTP 304 passthrough
- **WHEN** 已鉴权客户端携带 `If-None-Match: "v1"` 请求 `/api/fetch` 且上游返回 304 Not Modified
- **THEN** 代理返回状态码 304 及空响应体，并保留上游返回的 `ETag` 与 `Last-Modified`

### Requirement: Isolated server-side RSSHub RSSHUB_ACCESS_KEY injection
仅当配置了 `RSSHUB_ACCESS_KEY` 且目标 URL 主机名精确匹配受信任的 RSSHub 主机（默认 `rsshub.botgrove.me`）时，`/api/fetch` MUST 在服务端向出站请求注入 `key` 查询参数；严禁将 `RSSHUB_ACCESS_KEY` 发送至任何其他域名，也不得在响应体、响应头或错误日志中回显该密钥。

`/api/fetch` SHALL append the server-side `RSSHUB_ACCESS_KEY` query parameter only when the target host matches the configured trusted RSSHub host (default `rsshub.botgrove.me`), and SHALL NEVER send or echo that key to third-party hosts, responses, or error messages.

#### Scenario: Trusted RSSHub host receives server-side access key
- **GIVEN** 代理环境配置了 `RSSHUB_ACCESS_KEY`
- **WHEN** 客户端通过 `/api/fetch` 请求 `https://rsshub.botgrove.me/sspai/matrix`
- **THEN** 出站请求自动附加服务端 `key` 参数，且客户端无需也无法获知密钥明文

#### Scenario: Third-party feed host never receives RSSHUB_ACCESS_KEY
- **GIVEN** 代理环境配置了 `RSSHUB_ACCESS_KEY`
- **WHEN** 客户端通过 `/api/fetch` 请求 `https://example.com/rss.xml`
- **THEN** 出站请求 URL 不包含任何额外注入的 `key` 参数

### Requirement: Per-client rate limiting
`/api/fetch` MUST 对单个客户端（按令牌或来源 IP 划分）实施轻量滑动窗口限流；超过阈值时 MUST 返回 HTTP 429 JSON 错误并附带 `Retry-After` 响应头。

`/api/fetch` SHALL enforce a lightweight per-client rate limit and return HTTP 429 JSON with a `Retry-After` header when exceeded.

#### Scenario: Burst requests beyond limit receive HTTP 429
- **WHEN** 同一客户端在单个限流窗口内发送超出上限的 `/api/fetch` 请求
- **THEN** 超限请求被拒绝并返回 HTTP 429 JSON 错误及 `Retry-After` 响应头
