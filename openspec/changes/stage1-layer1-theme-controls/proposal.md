# Proposal: 第 1 层中国色预设、明暗切换与液态玻璃控制 / Layer 1 Zhongguose Presets, Color Schemes & Liquid Glass Controls

## Why

阶段 1 的纯白棉纸阅读器（`stage1-web-reader-ui`）与真实订阅抓取同步（`stage1-live-feed-sync`）已合并。[ADR-0004](../../../docs/adr/0004-theme-and-design-system.md) 明确了第 1 层可视化设计令牌控制（中国色官方预设、浅/深/跟随系统切换、液态玻璃模糊度与通透度滑块、正文字阶与行宽），此前为优先打磨纯白默认质感而在 [`DESIGN.md`](../../../DESIGN.md) 暂缓了切换器 UI。现在底层功能已完备，适合正式解锁第 1 层完整外观控制，同时保持默认素宣纯白零回归。

Stage 1's pure-white cotton-paper reader (`stage1-web-reader-ui`) and live feed sync (`stage1-live-feed-sync`) are now merged. [ADR-0004](../../../docs/adr/0004-theme-and-design-system.md) specifies Layer 1 visual design-token controls (official `zhongguose` palettes, light/dark/system switching, liquid glass blur and opacity sliders, and reading measure), whose switcher UI was deferred in [`DESIGN.md`](../../../DESIGN.md) while polishing the default canvas. Unlocking these controls completes ADR-0004 Layer 1 while keeping the pure-white cotton-paper default intact.

## What Changes

- **保留纯白默认并扩展中国色官方预设 / Official `zhongguose` presets with untouched pure-white default**：保留 `cotton`（素宣纯白 `#ffffff`）作为默认预设，并在 `:root[data-lantern-preset]` 上新增 3 套经 `zhongguose` MCP 与对比度实测校验的官方预设：`ivory`（宣纸象牙白）、`celadon`（天青月白）与 `bamboo`（竹月藕荷）。
- **浅色 / 深色 / 跟随系统三态明暗切换 / Light / dark / system color-scheme switching**：通过 `:root[data-lantern-theme="light" | "dark"]` 为 4 套预设提供对应的浅色纸面与克制矿物深色方案（绝不使用 `#000000`，全部组合满足 WCAG AA `>= 4.5:1`），并在 `system` 模式下实时监听系统 `prefers-color-scheme`。
- **液态玻璃模糊度与通透度滑块及无障碍回退 / Liquid glass blur & opacity controls with a11y fallbacks**：开放 `--lantern-glass-blur`（`0px`–`32px`，默认 `24px`）与 `--lantern-glass-opacity`（`0.55`–`1.00`，默认 `0.80`），由各主题 `--lantern-glass-rgb` 驱动悬浮胶囊与抽屉玻璃质感；在 `prefers-reduced-transparency: reduce` 与 `prefers-contrast: more` 下自动退化为高对比度不透明表面。
- **黄金行宽控制与一键恢复默认 / Reading measure slider & one-click Layer 1 reset**：支持调整阅读区行宽 `--lantern-measure`（`34rem`–`46rem`，默认 `39rem`），并在控制抽屉提供「恢复默认外观」，仅重置第 1 层外观偏好，不动第 2 层 CSS 片段与代理配置。
- **同步本地持久化与深色模式修复 / Synchronous persistence & dark-mode surface fixes**：通过 `localStorage`（`lantern.appearance.v1`）在首次渲染前同步写入根节点属性避免深色闪白，同时修复 `WelcomeGallery` 主按钮 `text-white`、`.lantern-paper-grain` 深色混合模式、`::selection` 与 `--primary-foreground` 的深色对比度隐患；实施阶段同步更新 [`DESIGN.md`](../../../DESIGN.md) 以反映第 1 层控制正式启用。

## Capabilities

### New Capabilities

<!-- None -->

### Modified Capabilities

- `live-theme-customization`: 在保留纯白棉纸默认表面、第 1 层排版/平静阅读开关及第 2 层 Obsidian 风格 CSS 片段（含 HTML 剥离与 `?safe_mode=1`）的基础上，新增官方中国色预设切换、浅/深/跟随系统明暗模式、WCAG AA 对比度保障、液态玻璃模糊/通透度控制与无障碍不透明回退、行宽调节，以及第 1 层外观的同步本地持久化与重置能力。

## Impact

- **Protocol & App State (`packages/protocol`, `packages/app-state`)**：新增外观偏好类型、取值钳制/校验工具函数与 `useLanternWorkspace` 第 1 层外观状态、复位方法及单元测试。零新增运行时依赖，不改动 Dexie 表结构。
- **Web App (`apps/web`)**：扩展 `src/styles/tokens.css` 与 `src/styles/globals.css`（三层令牌与 8 套明暗配色、`@media` 无障碍降级）；新增 `src/lib/appearance.ts` 及单元测试（含全部 8 组配色的自动化 WCAG AA 对比度校验）；更新 `src/main.tsx`、`src/App.tsx`、`src/components/ReadingControlsDrawer.tsx`、`src/components/WelcomeGallery.tsx`、`src/components/CommandPalette.tsx` 与 `src/App.test.tsx`。
- **Docs (`DESIGN.md`, `WORKLOG.md`)**：实施时更新 [`DESIGN.md`](../../../DESIGN.md) 解除「暂缓第 1 层主题切换面板」限制并保持纯白默认，完成后追加 [`WORKLOG.md`](../../../WORKLOG.md) 记录。
