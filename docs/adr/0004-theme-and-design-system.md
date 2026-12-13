# ADR-0004：三层主题系统与现代新国风液态玻璃设计语言 / Three-layer theme system and Neo-Chinese Liquid Glass design language

- 状态 / Status: Accepted
- 日期 / Date: 2026-12-02（2026-12-13 同步现代博物与中英混排字体定案）
- 决策者 / Deciders: Alex Chen

## 背景 / Context

此前 `AGENTS.md` 与 `openspec/config.yaml` 将主题系统列为未决事项。在完成阶段 1 模块化架构（[ADR-0003](0003-stage1-tech-stack.md)）与 OpenSpec 流程迁移（[ADR-0002](0002-adopt-openspec.md)）后，需要明确 Lantern 的主题开放架构、默认视觉美学方向与设计令牌契约，以便 `apps/web` 视觉壳与未来多端按同一套规范落地。

Previously, `AGENTS.md` and `openspec/config.yaml` kept the theme system undecided. With the Stage 1 modular architecture ([ADR-0003](0003-stage1-tech-stack.md)) and OpenSpec workflow ([ADR-0002](0002-adopt-openspec.md)) now in place, we need a clear theming architecture, flagship aesthetic direction, and token contract before building `apps/web`.

## 决策 / Decision

1. **三层递进主题架构（分阶段交付）**：
   - **第 1 层（阶段 1 交付）**：可视化设计令牌控制，包含基于中国色 MCP（`zhongguose.com`）的官方浅色预设主题、浅/深/跟随系统切换、玻璃模糊度与通透度滑块、主题色、衬线/无衬线切换、字号与行宽控制，跨 Web、桌面与移动端通用。
   - **第 2 层（阶段 1 交付）**：Obsidian 风格可逐个开关的用户 CSS 片段（snippets）。支持保存前实时预览（借鉴 Folo）、保存时剥离 HTML 标签（借鉴 Inoreader），并提供 `?safe_mode=1` 安全模式一键禁用自定义样式。
   - **第 3 层（阶段 2 交付）**：可分享安装的主题包（借鉴 NetNewsWire `.nnwtheme`），包含元数据清单、令牌覆写、CSS 与可选阅读区模板，导入时校验体积与 URL 协议。
2. **作用范围（Obsidian 全界面开放）**：自定义 CSS 片段与未来主题包可作用于整个应用界面（侧边栏、时间线、阅读区、工具栏与弹窗），而不只限于正文区。所有界面容器暴露稳定的语义 CSS 变量（`--lantern-*`）与稳定区块属性（`data-lantern-region`），不依赖易变的哈希类名。
3. **默认美学北极星（2026-12-13 与 `lantern-ios` 同步更新）**：**现代博物（Modern Museum：`#FFFFFF` / `#22356F` / `#596893` / `#EDEFF3` / 陶土印 `#C97B63`）默认 + 官方中国色预设（`cotton`、`ivory`、`celadon`、`bamboo`）× DailyArt 现代画册平衡 × Glisse 液态玻璃优先**。
   - 色彩来源：默认 `museum` 对齐 iOS 端现代博物色板，并内置取自 `zhongguose` MCP 官方色谱的「素宣纯白」「宣纸象牙白」「天青月白」「竹月藕荷」预设及各自深色模式，完整令牌表见根目录 [`DESIGN.md`](../../DESIGN.md)。
   - 组件与玻璃材质：Web 端以 Tailwind CSS v4 + `shadcn/ui`（通过官方 CLI 按需复制源码，不整仓克隆）作为无障碍基础组件底座，并在顶部栏与悬浮交互控件上按需叠加 `glisse` 液态玻璃组件，统一由 `--lantern-*` 映射到 shadcn 语义变量与 `--lg-*` 换肤。
   - 排版与平衡：借鉴 Uizze 采集的 DailyArt 美术馆留白平衡（`0.5px` 温润极细线、12–16px 现代微圆角、无标题眉标、无图首字母线框方块与纯净大图检视）与 `VoltAgent/awesome-design-md` 的结构化 `DESIGN.md` 规范。
4. **中英混排字体系统（方案 A 定案，2026-12-13）**：展示与 UI 导航采用自托管单字重 `Cal Sans` SemiBold（SIL OFL 1.1）+ `Noto Sans SC` / `PingFang SC`（禁用伪粗体，靠字阶、字距与墨色拉层级）；第 1 层阅读控制内置「现代博物（`Cal Sans` + 思源黑体）」「宋韵画册（`Newsreader` + 思源宋体）」「温润文楷（霞鹜文楷 / 楷体回退）」三档切换及 `--p-scale` 比例缩放，不打包 >10MB 全量中文字体。

1. **Three-layer theme architecture (phased delivery)**:
   - **Layer 1 (Stage 1)**: Visual design-token controls backed by official `zhongguose` MCP light presets, light/dark/system switching, glass blur/opacity sliders, accent color, sans/serif toggle, font size, and reading measure — portable across Web, Desktop, and Mobile.
   - **Layer 2 (Stage 1)**: Obsidian-style toggleable user CSS snippets with live preview before save (Folo pattern), HTML-tag stripping on save (Inoreader pattern), and `?safe_mode=1` recovery.
   - **Layer 3 (Stage 2)**: Shareable installable theme packs (NetNewsWire `.nnwtheme` pattern: manifest + token overrides + CSS + optional reader template) with size and URL-scheme validation.
2. **Scope (Obsidian-style full app)**: User CSS snippets and theme packs target the entire UI (sidebar, timeline, reader pane, toolbars, dialogs) via stable semantic CSS custom properties (`--lantern-*`) and `data-lantern-region` hooks, never hashed class names.
3. **Flagship aesthetic direction (updated 2026-12-13 for `lantern-ios` parity)**: **Modern Museum default (`#FFFFFF` / `#22356F` / `#596893` / `#EDEFF3` / terracotta dot `#C97B63`) + Light Neo-Chinese `zhongguose` presets (`cotton`, `ivory`, `celadon`, `bamboo`) × Liquid Glass (`glisse`) × DailyArt gallery-monograph pacing**. Exact color values and three-layer token contracts live in [`DESIGN.md`](../../DESIGN.md).
4. **CJK-Latin typography decided (Option A, 2026-12-13)**: Display and UI chrome use self-hosted single-weight `Cal Sans` SemiBold (SIL OFL 1.1) paired with CJK sans (`Noto Sans SC` / `PingFang SC`) with no synthetic bolding; body typography offers `sans` (Modern Museum), `serif` (Newsreader + Noto Serif SC), and `wenkai` (LXGW WenKai / Kaiti fallback) without >10MB CJK font bundles.

## 后果 / Consequences

- 好处 / Positive:
  - 解除 `AGENTS.md` 与 `openspec/config.yaml` 中的「主题系统未决」阻塞，团队可以正式起草阶段 1 OpenSpec 功能变更。
  - 三层令牌体系（基础色阶 → `--lantern-*` 语义令牌 → 组件/`--lg-*` 令牌）让第 1 层滑块、第 2 层 CSS 片段与第 3 层主题包共享同一底座。
  - 默认内置中国色浅色系加 DailyArt 画册留白赋予 Lantern 极强产品辨识度，同时严格守住 4.5:1 无障碍对比度。
  - Unblocks Stage 1 OpenSpec proposals by resolving the open theme-system question.
  - A single three-layer token architecture powers Layer 1 controls, Layer 2 snippets, and Layer 3 theme packs cleanly.
  - Curated `zhongguose` light palettes + DailyArt editorial restraint create a distinctive, legible identity while maintaining >= 4.5:1 contrast.
- 代价 / Negative:
  - 全界面开放 CSS 片段要求组件层长期保持 `data-lantern-region` 与 `--lantern-*` 变量命名向后兼容。
  - 液态玻璃在低配设备或开启「减少透明效果」时必须平滑回退到高对比度不透明纸面。
  - Full-app CSS customization requires long-term stability for `data-lantern-region` attributes and `--lantern-*` custom properties.
  - Liquid Glass must gracefully degrade to opaque high-contrast surfaces under `prefers-reduced-transparency` or lower-end GPUs.
- 后续 / Follow-up:
  - 已于 2026-12-13 完成与 iOS 端同步的现代博物默认色板及方案 A 中英混排字体落地，并同步至 [`DESIGN.md`](../../DESIGN.md)。
  - 后续 Stage 2 继续扩展第 3 层可分享主题包与多端同步契约。
  - Completed the Modern Museum default palette & Option A CJK-Latin typography sync with `lantern-ios` on 2026-12-13 (documented in [`DESIGN.md`](../../DESIGN.md)).
  - Proceed to Stage 2 Layer 3 shareable theme packs and multi-device sync.

## 考虑过的方案 / Alternatives considered

| 方案 / Option | 为何未选 / Why not |
| --- | --- |
| 仅开放文章阅读区样式 / Reading-pane-only CSS | 限制了 Obsidian 风格的整机个性化体验，削弱 Lantern 的差异化。 / Too restrictive compared to Obsidian-style full-app customization. |
| 阶段 1 一次性做完三层含主题包市场 / Ship all 3 layers in Stage 1 | 主题包解析、沙箱校验与打包分发会拖慢阶段 1 核心阅读与抓取交付。 / Theme-pack packaging and sandboxing would delay Stage 1 core reading delivery. |
| 仅靠固定内置皮肤、不开放用户 CSS / Built-in presets only | 无法满足极客读者的精细微调需求。 / Leaves power users without custom snippet control. |

## 关联 / Links

- 设计系统规范 / Design System: [`DESIGN.md`](../../DESIGN.md)
- 架构基础 / Architecture: [ADR-0003](0003-stage1-tech-stack.md)
- 机制调研 / Research: [`research/rss-reader-mechanisms.md`](../../research/rss-reader-mechanisms.md)
- Uizze 参考 / Visual references: DailyArt (`https://uizze.com/packs/5a7845c7-74f7-4da9-9879-496c1d90b073`) · Apple Developer (`https://uizze.com/packs/2f41826f-a323-4682-8a22-4917f47e086e`) · Wikipedia (`https://uizze.com/packs/7ff83830-7f92-4009-9535-8eb0cd316ca5`)
- 取代 / Supersedes: 无 / None
- 被取代 / Superseded by: 无 / None
