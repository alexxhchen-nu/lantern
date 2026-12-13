# live-theme-customization Specification

## Purpose

TBD - created by archiving change stage1-web-reader-ui. Update Purpose after archive.

## Requirements

### Requirement: Layer 1 typography, calm-reading controls, and theme-ready token foundation
The application SHALL render on a Modern Museum default surface backed by `--lantern-*` CSS variables, SHALL pair `Cal Sans` SemiBold (SIL OFL 1.1) with Chinese sans (`Noto Sans SC`, `PingFang SC`) for display and UI chrome using size, tracking, and ink rather than synthetic bolding plus left alignment and `tabular-nums`, and SHALL provide reading controls for 3 body modes (`sans`, `serif`, `wenkai`), `--p-scale`, and calm toggles without >10MB CJK font bundles.

#### Scenario: Adjusting typography and calm controls updates the reader live
- **GIVEN** the user opens the reading controls popover in the web reader
- **WHEN** the user switches body typography to 宋韵画册 or 温润文楷 and adjusts `--p-scale`
- **THEN** the centered reading canvas body font updates immediately without reloading while titles and UI chrome keep `Cal Sans` + CJK sans hierarchy and `--lantern-*` semantic tokens intact

#### Scenario: CJK-Latin typography loads without blocking first paint with oversized CJK bundles
- **GIVEN** the web application loads on a cold cache
- **WHEN** webfont assets are resolved for `Cal Sans`, Latin/CJK sans and serif, or `wenkai`
- **THEN** only lightweight Latin assets (`CalSans-SemiBold` with `CalSans-OFL.txt` attribution) and incremental/fallback CJK fonts load with `font-display: swap`, never blocking initial render with >10MB full CJK font files

### Requirement: Layer 2 Obsidian-style full-UI CSS snippets with safety rails
The application MUST allow users to create, toggle, and live-preview custom CSS snippets targeting the entire UI via stable `data-lantern-region` hooks, MUST strip HTML tags on save, and MUST disable all user snippets when `?safe_mode=1` is present in the URL.

#### Scenario: Live preview and safe-mode bypass of CSS snippets
- **GIVEN** a user creates and enables a CSS snippet targeting `[data-lantern-region="reader"]`
- **WHEN** the user saves the snippet
- **THEN** any embedded HTML tags are stripped and the sanitized CSS takes effect immediately across the interface
- **AND** reloading with `?safe_mode=1` disables all user CSS snippets and displays a safe-mode indicator

### Requirement: Layer 1 official zhongguose presets and light/dark/system color schemes
应用 SHALL 将 `museum`（现代博物：`#FFFFFF` / `#22356F` / `#596893` / `#EDEFF3`，未读点与星标用 `#C97B63`；深色 `#0E1428` / `#F9F5EB` / `#989FB3` / `#D3937E`）设为默认预设，保留 `cotton`、`ivory`、`celadon` 与 `bamboo` 预设及 `light`/`dark`/`system` 切换，共 10 组配色不含 `#000000` 且文本对比度满足 WCAG AA `>= 4.5:1`。

#### Scenario: Switching official zhongguose preset updates root tokens live while keeping pure-white cotton default
- **GIVEN** a freshly initialized web workspace with no prior appearance override
- **WHEN** the application mounts before user customization, and then the user switches presets
- **THEN** the document root mounts with `data-lantern-preset="museum"` and `data-lantern-theme="light"`, rendering `#ffffff` canvas with `#22356F` ink and `#C97B63` reserved for unread dots and star seals
- **AND** selecting `cotton`, `ivory`, `celadon`, or `bamboo` updates `data-lantern-preset` and `--lantern-*` tokens immediately without reloading, keeping `cotton` as pure-white `#ffffff`

#### Scenario: Switching between light, dark, and system color schemes updates resolved theme live
- **GIVEN** the user opens reading controls or the command palette
- **WHEN** the user selects `dark`, `light`, or `system` color scheme
- **THEN** `data-lantern-theme` resolves to `"dark"` or `"light"` immediately across sidebar, reader, timeline, and floating chrome
- **AND** in `system` mode the application tracks `prefers-color-scheme` and updates live when the OS theme changes

#### Scenario: All preset and color-scheme combinations satisfy WCAG AA >= 4.5:1 contrast
- **GIVEN** all ten preset-and-scheme combinations (`museum`, `cotton`, `ivory`, `celadon`, and `bamboo` in both `light` and `dark`)
- **WHEN** contrast ratios are evaluated for title, body, muted ink, accent, and primary button foreground against their surfaces (with `museum` terracotta restricted to non-text dot/star seals)
- **THEN** every text pair meets or exceeds `4.5:1` WCAG AA contrast and no dark surface uses `#000000`

### Requirement: Layer 1 liquid glass controls and accessibility fallbacks
应用 SHALL 提供第 1 层液态玻璃模糊度（`0px`–`32px`，默认 `24px`）与通透度（`0.55`–`1.00`，默认 `0.80`）控制以驱动悬浮工具栏与控制抽屉，并在 `prefers-reduced-transparency: reduce` 或 `prefers-contrast: more` 时自动回退为不透明表面。

#### Scenario: Adjusting glass blur and opacity sliders updates floating chrome live
- **GIVEN** the user opens the reading controls drawer
- **WHEN** the user adjusts glass blur to `12px` and glass opacity to `0.90`
- **THEN** the document root updates `--lantern-glass-blur` to `12px` and `--lantern-glass-opacity` to `0.90` immediately across `data-lantern-region="toolbar"` and `data-lantern-region="controls"`
- **AND** out-of-range inputs are clamped within `0px`–`32px` and `0.55`–`1.00`

#### Scenario: Reduced transparency and increased contrast preferences degrade glass to opaque surfaces
- **GIVEN** a user environment matching `@media (prefers-reduced-transparency: reduce)` or `@media (prefers-contrast: more)`
- **WHEN** floating dock or controls drawer glass surfaces render
- **THEN** `backdrop-filter` is disabled (`none`) and surface backgrounds resolve to opaque `--lantern-canvas` with visible hairline borders

### Requirement: Layer 1 reading measure control and synchronous local persistence
应用 SHALL 提供正文字数行宽调节（`--lantern-measure`，`34rem`–`46rem`，默认 `39rem`），通过 `localStorage`（`lantern.appearance.v1`）在首次渲染前同步恢复第 1 层外观偏好，并支持在不改动第 2 层片段与代理配置的前提下恢复默认外观。

#### Scenario: Adjusting reading measure updates article column width
- **GIVEN** the user is viewing an article in the centered reader
- **WHEN** the user adjusts the reading measure slider to `44rem`
- **THEN** the document root sets `--lantern-measure: 44rem` and the reader `<article>` width reflects the updated measure immediately without reload

#### Scenario: Reloading restores persisted Layer 1 appearance preferences without resetting Layer 2 snippets
- **GIVEN** persisted Layer 1 settings in `lantern.appearance.v1` alongside saved Layer 2 CSS snippets
- **WHEN** the application reloads in a browser
- **THEN** the persisted preset, resolved theme, typography, measure, and glass settings apply before first paint without clearing saved Layer 2 CSS snippets
- **AND** if `localStorage` is unavailable or contains malformed JSON, defaults apply safely without throwing

#### Scenario: Resetting appearance restores Layer 1 defaults while preserving Layer 2 CSS snippets and proxy settings
- **GIVEN** customized Layer 1 appearance settings alongside active Layer 2 CSS snippets and proxy settings
- **WHEN** the user triggers "恢复默认外观"
- **THEN** preset returns to `museum`, color scheme returns to `light`, typography returns to `sans` at `1.00` scale, glass returns to `24px` / `0.80`, reading measure returns to `39rem`, and layout/calm toggles return to defaults
- **AND** existing Layer 2 CSS snippets, proxy configuration, and `?safe_mode=1` snippet-bypass behavior remain intact
