# proxy-service-foundation Specification (Delta)

## MODIFIED Requirements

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
