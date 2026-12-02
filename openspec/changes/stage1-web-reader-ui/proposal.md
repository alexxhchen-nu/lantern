# Proposal: Stage 1 Web Reader UI（前端阅读器主界面）

## Why / 动机

阶段 1 单仓骨架（PR #6）已就绪，品牌哲学（[docs/brand-philosophy.md](../../../docs/brand-philosophy.md)）、治理后的设计规范（[DESIGN.md](../../../DESIGN.md)）与两张浅色原创素宣灯笼画册视觉也已定案；现在需要把 `apps/web` 从单条样例骨架升级为真正可用的前端阅读器主界面，同时兼顾重度 RSS 用户的键盘流效率与零 RSS 基础新手的「天空中的孔明灯」平静入门体验。

The Stage 1 monorepo scaffold, brand philosophy, governed `DESIGN.md`, and final daylight editorial lantern visuals are locked. We now build the full interactive Web Reader UI in `apps/web` serving both keyboard-driven power readers and zero-jargon casual readers.

## What Changes / 变更内容

- **三栏可拖拽阅读工作区**：以 `shadcn/ui` 底座叠加 `glisse` 液态玻璃单行顶栏与筛选分段条，构建可拖拽三栏布局（侧栏订阅树 + 三行带缩略图时间线 + 39rem 画册阅读区），支持 `j`/`k`/`s`/`m`/`o` 键盘导航、命令面板（`Cmd/Ctrl+K`）与 Reeder 5 风格的「隐藏未读角标」零焦虑开关。
- **零术语孔明灯欢迎屏与清空态**：将已定案的两张原创浅色画册图（素宣纯净三灯组与素宣独灯）引入 `apps/web/public/brand/`；首次打开无订阅时呈现 1–2 次点击直达内容的双入口欢迎画册（「点亮精选书单」与「导入 OPML / 订阅链接」），全部读完时展示素宣独灯与平静清空态。
- **第 1 层与第 2 层实时主题定制浮层**：实现官方中国色三预设（宣纸象牙白、天青月白、竹月藕荷）、正文体切换（现代无衬线 / 宋体 / 霞鹜文楷）、字阶 `--p-scale` 与玻璃通透度实时调参，以及 Obsidian 风格全界面 CSS 片段管理器（实时预览、HTML 标签剥离、`?safe_mode=1` 兜底）。
- **动效与领域隔离**：遵循 `DESIGN.md` 与 `oil-motion-effect` 规范，高频阅读操作短促可打断，浮层从触发处展开且关闭快 30%–40%，4-2-6 呼吸微动仅用于欢迎页或清空态的独灯并完整响应 `prefers-reduced-motion`。

## Capabilities / 能力边界

### New Capabilities
- `web-reader-workspace`: 三栏可拖拽桌面阅读工作区、单行液态玻璃顶栏、三行带缩略图四态列表、39rem 画册正文与键盘导航流。
- `casual-sky-onboarding`: 基于「天空中的孔明灯」哲学的零术语双入口欢迎画册、精选书单一键点亮与平静收件箱清空态。
- `live-theme-customization`: 第 1 层中国色预设/排版/零焦虑开关调参浮层，以及第 2 层 Obsidian 风格全界面 CSS 片段实时编辑器与安全模式兜底。

### Modified Capabilities
<!-- None: no existing specs in openspec/specs/ yet -->

## Impact / 影响范围

- **受影响包与应用**：主要改动 `apps/web`（组件、状态接线、静态画册资源、样式令牌与 Vitest 场景测试），以及按需扩展 `packages/app-state` 中纯无 DOM 的视图/筛选/主题偏好状态 hook。
- **不涉及范围**：本变更暂不修改 `apps/proxy` 后端接口或新增真实远程抓源服务，继续沿用 `LanternPorts` 注入的离线样例/本地 Dexie 存储适配器（后续由独立同步/抓源 OpenSpec 变更接入）。
- **新增依赖**：按需通过官方 `npx shadcn@latest add` 引入 `resizable`、`dialog`、`command`、`input`、`switch` 等组件源码（不整仓克隆）。
