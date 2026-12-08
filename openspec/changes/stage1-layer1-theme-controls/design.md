# Design: 第 1 层中国色预设、明暗切换与液态玻璃架构 / Layer 1 Zhongguose Presets, Color Schemes & Liquid Glass

## Context

动机见 [`proposal.md`](proposal.md)，行为契约见 [`specs/live-theme-customization/spec.md`](specs/live-theme-customization/spec.md)。当前系统已具备 [`tokens.css`](../../../../apps/web/src/styles/tokens.css) 三层令牌映射、[`globals.css`](../../../../apps/web/src/styles/globals.css) 的 Tailwind v4 `@theme inline` 显式桥接，以及 `useLanternWorkspace` 内的字体模式（`bodyFont`）与字阶（`fontScale`）状态；本文聚焦多预设色板、三态明暗切换、液态玻璃无障碍降级、同步持久化与深色模式兼容性。

See [`proposal.md`](proposal.md) for motivation and [`specs/live-theme-customization/spec.md`](specs/live-theme-customization/spec.md) for behavioral requirements. The codebase already implements the 3-layer CSS token bridge in `tokens.css` / `globals.css` and Layer 1 font controls in `useLanternWorkspace`.

## Goals / Non-Goals

**Goals:**
- 以 `data-lantern-preset`（`cotton` / `ivory` / `celadon` / `bamboo`）与 `data-lantern-theme`（`light` / `dark`）实现纯 CSS 令牌层正交切换，保持 `cotton` + `light` 默认值与现有语义变量契约向后兼容。
- 全部 8 套配色（4 预设 × 浅/深）通过 WCAG AA `>= 4.5:1` 对比度数学验证，深色表面不使用 `#000000`。
- 通过 `--lantern-glass-rgb`、`--lantern-glass-blur`、`--lantern-glass-opacity` 与 `.lantern-glass-surface` 统一驱动液态玻璃，支持系统降级。
- 首次挂载前同步应用持久化外观，避免深色模式首屏闪白（FOUC）。

**Non-Goals:**
- 不改变 Dexie / IndexedDB 表结构（外观偏好独立存储，不走异步 DB）。
- 不新增第 3 层外部主题包导入（留待阶段 2）。
- 不引入运行时第三方配色或 CSS-in-JS 库；不改动中英混排默认字族。

## Decisions

### 1. 八套 WCAG AA 实测校验色板矩阵 / Verified 8-Palette Token Matrix

所有浅色中国色基底取自 [ADR-0004](../../../../docs/adr/0004-theme-and-design-system.md) `zhongguose` MCP 色谱，并对深色矿物墨石色盘与浅色点缀色做了对比度校验（全组 7 项核心前景/背景比最低 `5.22:1`，均大于 `4.5:1`）：

| Preset | Scheme | Canvas (`--lantern-canvas`) | Soft (`--lantern-surface-soft`) | Title (`--lantern-ink-title`) | Body (`--lantern-ink-body`) | Muted (`--lantern-ink-muted`) | Accent (`--lantern-accent`) | Seal (`--lantern-seal`) | Primary Fg (`--primary-foreground`) | Glass RGB (`--lantern-glass-rgb`) | Min Contrast |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `cotton` | `light` | `#ffffff` | `#fafafa` | `#141413` | `#2e2e2d` | `#5c5c59` | `#141413` | `#c41e3a` | `#ffffff` | `255 255 255` | `5.84:1` |
| `ivory` | `light` | `#fffef8` | `#f8f4ed` | `#171615` | `#343336` | `#635e56` | `#2f6b69` | `#c41e3a` | `#fffef8` | `255 254 248` | `5.78:1` |
| `celadon` | `light` | `#eef7f2` | `#e1ece8` | `#142334` | `#2b333e` | `#4a5866` | `#1661ab` | `#b83b1d` | `#f4faf7` | `238 247 242` | `5.22:1` |
| `bamboo` | `light` | `#eef7f2` | `#e2efe9` | `#1a3b2e` | `#2f463b` | `#485f53` | `#1d735a` | `#a63b47` | `#f4faf7` | `238 247 242` | `5.26:1` |
| `cotton` | `dark` | `#141517` | `#1c1e21` | `#f2f1ec` | `#d4d3ce` | `#9a9994` | `#e6e4de` | `#f06a7a` | `#141517` | `28 30 33` | `5.85:1` |
| `ivory` | `dark` | `#181614` | `#221f1b` | `#f6f1e7` | `#d9d2c5` | `#a69d90` | `#6fb5b2` | `#f07080` | `#141615` | `34 31 27` | `6.13:1` |
| `celadon` | `dark` | `#101820` | `#17232e` | `#e9f1f5` | `#c8d6df` | `#90a6b5` | `#7ab4e8` | `#f27d60` | `#0e161d` | `23 35 46` | `6.31:1` |
| `bamboo` | `dark` | `#111b16` | `#18261f` | `#eaf4ee` | `#c8d9cf` | `#8fa99b` | `#6bc2a5` | `#eb7d88` | `#0e1712` | `24 38 31` | `6.23:1` |

**校验字段**：`title/canvas`、`body/canvas`、`muted/canvas`、`muted/soft`、`accent/canvas`、`seal/canvas`、`primary-foreground/accent`；同时随测试文件自动化锁定数值，防止后续调色跌破 WCAG AA。

### 2. CSS 令牌层、液态玻璃与无障碍回退 / CSS Attributes, Liquid Glass & A11y Fallback

- **根节点属性与 CSS 变量**：
  - 属性：`:root` 默认等同 `data-lantern-preset="cotton"` + `data-lantern-theme="light"`；运行时同步设置 `data-lantern-preset`、`data-lantern-theme`（解析后恒为 `"light"` 或 `"dark"`）、`data-lantern-font`，并在 `:root[data-lantern-theme="light"|"dark"]` 上声明原生 `color-scheme: light | dark`（使滚动条、原生控件匹配明暗）。
  - 数值变量：`--p-scale`（`0.85`–`1.30`，默认 `1`）、`--lantern-measure`（`34rem`–`46rem`，默认 `39rem`）、`--lantern-glass-blur`（`0px`–`32px`，默认 `24px`）、`--lantern-glass-opacity`（`0.55`–`1.00`，默认 `0.80`）。
  - 液态玻璃派生：`--lantern-glass: rgb(var(--lantern-glass-rgb) / var(--lantern-glass-opacity))`，悬浮胶囊（`[data-lantern-region="toolbar"]`）与右侧控制抽屉（`[data-lantern-region="controls"]`）统一使用 `.lantern-glass-surface`（`background-color: var(--lantern-glass); backdrop-filter: blur(var(--lantern-glass-blur)) saturate(1.18);`）替代硬编码 Tailwind `backdrop-blur-2xl`。
- **透明度与高对比度媒体查询降级**：
  - `@media (prefers-reduced-transparency: reduce)` 与 `@media (prefers-contrast: more)` 下，`.lantern-glass-surface` 强制覆盖为 `background-color: var(--lantern-canvas); backdrop-filter: none; -webkit-backdrop-filter: none;`，确保在减少透明或增强对比环境下保持完全不透明清晰边界。
- **对比方案**：使用 Tailwind `dark:` 类配合组件内双写样式 → 拒绝，因为会破坏 Obsidian 第 2 层自定义片段只需覆写 `--lantern-*` 的单一真源契约。

### 3. 同步 `localStorage` 持久化 vs IndexedDB / Synchronous `localStorage` Persistence

- **决策**：采用浏览器 `localStorage` 键 `lantern.appearance.v1`（与已有 `lantern.proxy.config.v1` 模式一致），在 [`main.tsx`](../../../../apps/web/src/main.tsx) 调用 `createRoot` 之前同步读取并向 `document.documentElement` 应用预设、解析后的明暗主题、字体、字阶、行宽与玻璃参数；若 `localStorage` 缺失（如 Node 26 jsdom 未启用 `--localstorage-file` 或隐私模式抛错）或 JSON 损坏，则安全捕获异常并回退默认值。
- **替代方案**：复用 IndexedDB / Dexie → 拒绝，因 IndexedDB 异步读取会导致深色模式刷新时首帧必然出现白屏闪烁（FOUC），且会无谓增加存储适配器变更面。
- **跨端状态解耦**：`@lantern/protocol` 定义平台无关的外观类型（`ThemePreset`、`ColorSchemePreference`、`ResolvedColorScheme`、`AppearancePreferences`），`@lantern/app-state` 提供默认值、数值钳制工具（`clampFontScale`、`clampGlassBlur`、`clampGlassOpacity`、`clampReadingMeasure`、`sanitizeAppearancePreferences`）与 `useLanternWorkspace` 完整状态及 `resetAppearance()`，使桌面/移动端未来可直接接各自同步存储实现。

### 4. 深色模式表面与交互规范修正 / Dark-Mode Hygiene & Existing Constraints

- **`WelcomeGallery.tsx` 主按钮修正**：将精选 Starter Pack 按钮硬编码的 `bg-[var(--lantern-ink-title)] text-white` 改为 `bg-[var(--primary)] text-[var(--primary-foreground)]`，确保浅色（白字深底）与深色（深墨字浅底）均有 >= 5.2:1 对比度。
- **棉纸颗粒与文本选区**：`:root[data-lantern-theme="dark"] .lantern-paper-grain` 切换为 `mix-blend-mode: screen; opacity: 0.022;`（避免 `multiply` 在暗底上变黑脏污）；`::selection` 背景改用 `var(--lantern-surface-active)`，前景用 `var(--lantern-ink-title)`；深色模式下调整 `--lantern-hairline`（`rgba(244, 241, 234, 0.10)`）、`--lantern-hairline-strong`（`rgba(244, 241, 234, 0.20)`）与 `--lantern-shadow-float` 保证细线和浮层轮廓可辨。
- **编码规范防线**：保持 `globals.css` `@theme inline` 映射不变；控制抽屉所有滑块、预设卡、分段开关禁止使用 `transition-all`（仅允许 `color`、`background-color`、`border-color`、`transform`、`opacity`）；不新增多余 `role="status"` 元素以免破坏 `?safe_mode=1` 测试定位；恢复默认外观只重置第 1 层状态与 `lantern.appearance.v1`，不删改第 2 层 CSS 片段或代理配置。
- **`DESIGN.md` 同步更新**：实施时更新 [`DESIGN.md`](../../../../DESIGN.md) 说明第 1 层中国色预设、明暗切换与液态玻璃控件已解锁，同时保持纯白棉纸（`cotton`）作为唯一默认外观。

## Risks / Trade-offs

- [低端浏览器或无透明偏好环境中混合样式被第 2 层自定义 CSS 覆盖] → `.lantern-glass-surface` 降级规则放在基础令牌层且文档明确建议片段只覆写 `--lantern-*` 与具体区域，同时保留 `?safe_mode=1` 兜底。
- [Node 26 / jsdom 测试环境中 `window.localStorage` 不可用导致直接读取抛错] → `readAppearancePreferences()` 与 `saveAppearancePreferences()` 全部封装 `try/catch` 与环境能力探测，参照 `proxy-fetcher.ts` 零异常回退默认对象。
- [滑块高频拖动触发大量同步 `localStorage` 写入] → CSS 变量实时写入 `documentElement.style` 保持零阻塞，存储写入随 React 状态更新仅序列化极小 JSON（< 250B），开销可忽略。
