# proxy-service-foundation Specification

## Purpose

TBD - created by archiving change stage1-monorepo-scaffold. Update Purpose after archive.

## Requirements

### Requirement: Health readiness endpoint
独立薄代理服务 `apps/proxy` MUST 暴露无需鉴权的 `GET /api/health` 接口，返回 HTTP 200 与包含服务状态的 JSON 响应。

#### Scenario: Health check returns ok JSON
- **WHEN** 客户端向 `GET /api/health` 发起请求
- **THEN** 服务返回状态码 200、`Content-Type: application/json` 及 `{"ok": true}` 载荷

### Requirement: Constant-time Bearer token guard on protected API routes
所有受保护的 `/api/*` 路由（包括 `/api/fetch` 与 `/api/protected/*`，除 `/api/health` 外）MUST 校验 `Authorization: Bearer <token>` 请求头，并使用恒定时间字节比对校验服务端访问令牌，不得泄漏令牌明文或比对耗时差异。

All protected `/api/*` routes (including `/api/fetch` and `/api/protected/*`, excluding `/api/health`) SHALL validate the `Authorization: Bearer <token>` header using constant-time byte comparison against the configured server token.

#### Scenario: Missing or invalid token is rejected
- **WHEN** 客户端向受保护路由发送缺失或错误 Bearer 令牌的请求
- **THEN** 服务返回 HTTP 401 JSON 错误且不继续执行下游处理器

#### Scenario: Valid token passes auth middleware
- **GIVEN** 代理服务配置了服务端访问令牌环境变量
- **WHEN** 客户端携带匹配的 `Authorization: Bearer <token>` 访问受保护路由
- **THEN** 鉴权中间件放行请求进入下游处理器

#### Scenario: Unauthenticated /api/fetch request is rejected with HTTP 401
- **WHEN** 客户端向 `/api/fetch` 发送缺失或错误 Bearer 令牌的请求
- **THEN** 服务返回 HTTP 401 JSON 错误且不发起上游抓取

### Requirement: CORS allowlist and Workers observability
`apps/proxy` MUST 对允许的来源配置显式 CORS 响应头以服务跨端客户端，并在 Worker 配置中同时启用日志与链路追踪可观测性。

#### Scenario: Preflight CORS request succeeds for allowed origin
- **WHEN** 浏览器从允许的前端来源向 `/api/*` 发送 `OPTIONS` 预检请求
- **THEN** 代理返回允许该来源与 `Authorization` 头的 CORS 响应头
