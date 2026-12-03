# web-shell-foundation Specification

## Purpose

TBD - created by archiving change stage1-monorepo-scaffold. Update Purpose after archive.

## Requirements

### Requirement: Ivory White design tokens and stable region hooks
Web 视觉壳 MUST 在默认浅色模式下应用 `DESIGN.md` 定义的象牙白 `#fffef8` 与中国色 `--lantern-*` 语义变量，并在主界面容器上暴露稳定的 `data-lantern-region` 属性（`toolbar`、`sidebar`、`timeline`、`reader`）。

#### Scenario: Default web shell renders with design tokens and region hooks
- **WHEN** 浏览器加载 `apps/web` 首屏
- **THEN** 页面根元素加载 `--lantern-canvas: #fffef8` 等语义变量，且 DOM 中存在 `toolbar`、`sidebar`、`timeline`、`reader` 四个稳定区块标记

### Requirement: Safe mode disables user custom CSS snippets
Web 视觉壳 MUST 支持通过 URL 查询参数 `?safe_mode=1` 进入安全模式，立即跳过加载任何用户自定义 CSS 片段并显示清晰提示。

#### Scenario: Safe mode query parameter bypasses user CSS snippets
- **GIVEN** 本地已启用一条用户自定义 CSS 片段
- **WHEN** 用户带 `?safe_mode=1` 参数打开 Web 应用
- **THEN** 自定义 CSS 片段 MUST 不被注入页面，且界面提示当前处于安全模式

### Requirement: Zero-network mock adapter composition
`apps/web` MUST 仅在组合根注入存储与抓取实现；在本地离线或测试模式下可注入 `MockFetcher` 与内存/本地存储，不发起任何外部网络请求即可渲染三栏阅读骨架。

#### Scenario: Web shell renders cleanly with MockFetcher
- **WHEN** `apps/web` 以 `MockFetcher` 模式启动并渲染
- **THEN** 三栏骨架正常显示占位内容且不产生未捕获错误或外部网络请求
