---
version: 1.0
name: lantern-design-system
description: >
  A quiet, contemporary Neo-Chinese (现代新国风) RSS reader anchored on an Ivory White
  (象牙白 #fffef8) gallery canvas inspired by DailyArt's generous negative space and
  mineral calm, paired with Glisse Liquid Glass interactive chrome (--lg-*) and
  official zhongguose MCP color presets. Editorial modern serif headlines
  (Newsreader + Noto Serif SC) pair with crisp humanist sans body/UI
  (Hedvig Letters Sans / DM Sans + Noto Sans SC), with optional full-serif and
  LXGW WenKai reading modes in Layer 1 settings.

colors:
  # Default Flagship Preset: 象牙白 × 宣纸松烟 (zhongguose MCP verified)
  canvas: "#fffef8"           # 象牙白 Ivory White
  surface-soft: "#f7f5ee"     # 温润浅纸面
  surface-warm: "#f2e6ce"     # 荔肉白 (subtle warm highlight)
  surface-tint: "#f8f4ed"     # 汉白玉
  ink-title: "#171615"        # 墨色 (primary display & headings)
  ink-body: "#343336"         # 松烟墨 (long-form body >= 4.5:1)
  ink-muted: "#6e6961"        # 矿物暖褐灰 (>= 4.5:1 on ivory)
  accent: "#3f7a78"           # 现代蓝翠竹 (active state, unread dot, links)
  accent-ochre: "#8c7656"     # 深暖赭 (DailyArt mineral secondary)
  accent-slate: "#4f6473"     # 烟青蓝 (technical & code accent)
  seal: "#c41e3a"             # 朱墙 (star / bookmark seal)
  hairline: "rgba(87, 73, 54, 0.10)"
  hairline-strong: "rgba(87, 73, 54, 0.20)"
  glass-surface: "rgba(255, 254, 248, 0.80)"

typography:
  # Default Pairing E: 现代画报混搭 (Modern Editorial Hybrid, inspired by Claude + DailyArt)
  display:
    fontFamily: '"Newsreader", "Noto Serif SC", "Songti SC", serif'
    fontSize: "2.05rem"
    fontWeight: 600
    lineHeight: 1.28
    letterSpacing: "-0.02em"
    textWrap: "balance"
  heading-2:
    fontFamily: '"Newsreader", "Noto Serif SC", "Songti SC", serif'
    fontSize: "1.22rem"
    fontWeight: 600
    lineHeight: 1.35
    letterSpacing: "-0.02em"
    textWrap: "balance"
  body:
    fontFamily: '"Hedvig Letters Sans", "DM Sans", "Noto Sans SC", "PingFang SC", sans-serif'
    fontSize: "1.0rem"
    fontWeight: 400
    lineHeight: 1.84
    measure: "39rem"
    textWrap: "pretty"
  ui:
    fontFamily: '"Hedvig Letters Sans", "Noto Sans SC", "PingFang SC", sans-serif'
    fontSize: "0.8125rem"
    fontWeight: 500
    lineHeight: 1.4
  meta:
    fontFamily: '"Hedvig Letters Sans", "Noto Sans SC", "PingFang SC", sans-serif'
    fontSize: "0.75rem"
    fontWeight: 400
    fontVariantNumeric: "tabular-nums"
  code:
    fontFamily: '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace'
    fontSize: "0.85em"
  reader-options:
    sans: '"Hedvig Letters Sans", "DM Sans", "Noto Sans SC", "PingFang SC", sans-serif'
    serif: '"Newsreader", "Noto Serif SC", "Songti SC", serif'
    wenkai: '"Hedvig Letters Serif", "LXGW WenKai", "Kaiti SC", serif'

radii:
  control-pill: "999px"
  plate: "16px"
  list-item: "14px"
  thumb: "12px"
  quote: "12px"
  code-inline: "6px"

elevation:
  rule: "Hairline 1px border OR soft Glisse glass depth — never both a 1px border and a heavy drop shadow on flat cards."
  header-glass: "backdrop-filter: blur(22px) saturate(1.65)"

components:
  foundation: "shadcn/ui + Tailwind CSS v4 (added via official npx shadcn@latest CLI in Stage 1 scaffold; never git-cloned whole)"
  liquid-glass: "glisse (layered for Liquid Glass floating chrome, Toolbar, SegmentedControl, Slider, Switch)"
  shadcn-preferred:
    - ResizablePanelGroup (three-pane desktop split)
    - Command (cmdk command palette)
    - Dialog / Popover / DropdownMenu / Tooltip / Input
  glisse-preferred:
    - Toolbar / SegmentedControl / Slider / Switch / Glass surfaces
  theming-bridge: "Map --lantern-* semantic tokens to both shadcn CSS variables (--background, --foreground, --primary, --border) and Glisse --lg-* (--lg-fill, tint, data-theme)."
---

# Lantern 设计系统 / Design System

> 本文件遵循 `VoltAgent/awesome-design-md` 与 Google Stitch `DESIGN.md` 规范，对应架构决策：[ADR-0004](docs/adr/0004-theme-and-design-system.md)。

## 1. 美学北极星 / Aesthetic North Star

**象牙白画册纸面（`#fffef8`）× DailyArt 留白平衡 × 现代新国风中国色 × Glisse 液态玻璃控件。**

- **当代新国风而非复古堆砌**：主画布采用中国色 MCP 的「象牙白 `#fffef8`」，去掉多余彩色渐变块与厚重卡片阴影，只用 1px 温润细线、12–16px 柔和微圆角和克制留白托住文字与图像。
- **shadcn/ui 底座 + Glisse 液态玻璃**：Web 端以 Tailwind CSS v4 + `shadcn/ui`（通过官方 CLI 按需引入组件源码）作为无障碍组件底座（三栏拖拽分隔、命令面板、表单、菜单、弹窗），并在顶部栏与悬浮控件上叠加 `glisse` 液态玻璃组件；两套组件统一由 `--lantern-*` 语义变量驱动，保证切换中国色预设与 Obsidian CSS 片段时全域一致。
- **DailyArt 画册节奏**：低饱和矿物点缀（蓝翠竹 `#3f7a78`、暖赭 `#8c7656`、朱墙 `#c41e3a`），文章配图与正文墨色成为绝对主角；不放标题上方的大写眉标（ban kicker-above-heading），让主标题直接开篇。

## 2. 三层主题与令牌架构 / Three-Layer Token & Theme Architecture

```text
Layer A: Primitive Tokens   -> 中国色 MCP 官方原始色值（如 --zgs-xiangyabai: #fffef8）
Layer B: Semantic Tokens    -> 稳定对外契约（--lantern-canvas, --lantern-surface, --lantern-ink-*, --lantern-accent, --lantern-seal）
Layer C: Component Tokens   -> 映射到 Glisse (--lg-fill, tint) 与 CSS Modules 局部样式
```

### 开放层级与安全护栏 / Customization Layers & Safety Rails

| 层级 / Layer | 交付阶段 / Stage | 能力 / Capability | 安全与兼容护栏 / Guardrails |
| --- | --- | --- | --- |
| 第 1 层：可视化调参 / Visual Controls | Stage 1 | 中国色内置预设、浅/深/系统模式、玻璃模糊与通透滑块、主色、排版比例 `--p-scale`、正文体切换（无衬线 / 宋体 / 霞鹜文楷） | 跨 Web、桌面与移动端全端生效；遵守 `>= 4.5:1` 对比度底线 |
| 第 2 层：样式片段 / CSS Snippets | Stage 1 | Obsidian 式逐个开关的用户 CSS，作用于全界面 | 保存前实时预览（Folo）；保存剥离 HTML 标签（Inoreader）；`?safe_mode=1` 一键禁用兜底 |
| 第 3 层：主题包 / Theme Packs | Stage 2 | NetNewsWire `.nnwtheme` 风格可分享包（清单 + 令牌 + CSS + 可选阅读模板） | 导入前校验体积上限与 URL 协议白名单 |

### 稳定语义区块契约 / Stable Region Hooks

- `data-lantern-region="sidebar"` — 左侧订阅分组树（Glisse `Sidebar`）
- `data-lantern-region="timeline"` — 中间三行带缩略图文章列表
- `data-lantern-region="reader"` — 右侧画册式文章阅读区（39rem 黄金阅读宽）
- `data-lantern-region="toolbar"` — 顶部/悬浮液态玻璃操作栏（Glisse `Toolbar` / `SegmentedControl`）
- `data-lantern-region="controls"` — 主题与排版控制浮层（Glisse `Sheet` / `Modal`）

## 3. 官方中国色预设（取自 `zhongguose` MCP）/ Official `zhongguose` Presets

1. **宣纸象牙白（默认旗舰 / Default Flagship）**：象牙白 `#fffef8`、汉白玉 `#f8f4ed`、荔肉白 `#f2e6ce`、墨色 `#171615`、松烟墨 `#343336`、现代蓝翠竹 `#3f7a78`、朱墙 `#c41e3a`。
2. **天青月白 / Celadon Mist**：月白 `#eef7f2`、云峰白 `#d8e3e7`、远天蓝 `#d0dfe6`、月白天青 `#C6D7DB`、钢青 `#142334`、青灰 `#2b333e`、靛青 `#1661ab`、朱红 `#ed5126`。
3. **竹月藕荷 / Bamboo & Lotus Dew**：月白 `#eef7f2`、竹月 `#BCE5D6`、淡绯 `#f2cac9`、淡青紫 `#e0c8d1`、墨绿 `#1A3B2E`、白屈菜绿 `#485b4d`、青矾绿 `#2c9678`、莓红 `#c45a65`。

## 4. 中英混排字体系统 / Typography System

已通过 `/impeccable typeset` 审计与实渲染核验（零 `overused-font` 与零 `kicker-above-heading` 告警）：

- **默认方案（现代画报混搭 / Modern Editorial Hybrid）**：
  - 标题（`h1` / `h2` / 列表标题）：`Newsreader` + `Noto Serif SC`（字距 `-0.02em`，`text-wrap: balance`），兼顾当代画廊高级感与紧凑现代比例。
  - 正文与 UI 控件：`Hedvig Letters Sans`（Uizze 授权同源）+ `DM Sans` + `Noto Sans SC`（正文行高 `1.84`，`text-wrap: pretty`，行宽 `39rem` 约 34 汉字，数字与时间戳启用 `tabular-nums`）。
  - 代码与 `rsshub://` 路由：`JetBrains Mono`（`0.85em`）。
- **第 1 层阅读字体可选模式**：用户可在控制浮层一键切换为**现代无衬线**（标题与正文全无衬线）、**宋韵画册**（正文切 `Newsreader` + `Noto Serif SC`，行高 `1.90`）或**温润楷书**（正文切 `Hedvig Letters Serif` + `LXGW WenKai`，行高 `1.95`），并支持 `--p-scale`（`0.85×`–`1.30×`）整体字阶缩放。
- **中文 Web 字体性能策略**：生产环境优先使用系统优质字体与按 `unicode-range` 分片的子集字体，绝不阻塞首屏渲染或打包完整 10MB+ 全量字体。

## 5. 无障碍与降级底线 / Accessibility & Degradation Floor

- 全部正文与次级文字在真实渲染背景像素上须达到 WCAG AA `>= 4.5:1`（延续 [`prototype/contrast.py`](prototype/contrast.py) 实测标准）。
- 依赖 Glisse 内置的 `prefers-reduced-transparency`、`prefers-contrast: more`、`prefers-reduced-motion` 自动降级，以及原生 `<dialog>` 顶层焦点陷阱。
- 时间线固定保留**三行带缩略图**结构；定制 `::selection` 选中高亮与 `:focus-visible` 焦点环。
