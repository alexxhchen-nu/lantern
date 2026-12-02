# Lantern 设计规范 / Design System

更新：2026-12-02 · 架构依据：[ADR-0004](docs/adr/0004-theme-and-design-system.md) · 宁静视觉参考：[Headspace 拆解笔记](research/design-refs/headspace/README.md)

## 方向 / Direction

- 象牙白画册纸面与 DailyArt 留白平衡为底，融合现代新国风中国色与 Glisse 液态玻璃交互壳，面向双语深度读者与零 RSS 基础新手（用户确认）。
- 视觉主角为极简圆润、轻轻悬浮的新国风纸灯笼，采用 Headspace 风格两颗圆点眼睛加一条弧线微笑，无传统红金流苏堆砌（用户确认）。

## 品牌资产（不动）/ Brand Assets

- 旗舰基底：中国色 MCP 象牙白 `#fffef8`、墨色 `#171615`、松烟墨 `#343336`、现代蓝翠竹 `#3f7a78`、朱墙 `#c41e3a`（用户确认）。
- 官方内置三预设：宣纸象牙白（默认）、天青月白、竹月藕荷，原始色值定义于 `apps/web/src/styles/tokens.css`（用户确认）。
- 默认中英混排（现代画报混搭）：标题用 Newsreader + Noto Serif SC，正文与 UI 用 Hedvig Letters Sans + DM Sans + Noto Sans SC，代码与 `rsshub://` 路由用 JetBrains Mono（用户确认）。

## 领域边界 / Domain Split

- 欢迎页与收件箱清空态：采用宽留白画册构图、悬浮灯笼主角与 1 至 2 次点击直达内容的双入口引导，消除新手决策疲劳（用户确认）。
- 三栏日常阅读工作区：遵循工作区与内容浏览效率，顶部压成单行液态玻璃栏，不放占位口号，将首屏完整让给订阅列表与正文（Agent 推断）。

## 语义角色 / Semantic Roles

令牌与数值统一维护于 `apps/web/src/styles/tokens.css`，跨 shadcn 与 Glisse 映射：

- 表面与色彩：`--lantern-canvas` 作主画布，`--lantern-surface-soft` 与 `--lantern-surface-warm` 区分浅纸面与轻高光，`--lantern-accent` 仅用于激活态、未读点与主操作，`--lantern-seal` 仅用于星标印章（用户确认）。
- 文字与排版：`--lantern-ink-title` 用于标题（`text-wrap: balance`，字距 -0.02em），`--lantern-ink-body` 用于正文（行高 1.84、黄金行宽 39rem、`text-wrap: pretty`），`--lantern-ink-muted` 与等宽数字 `tabular-nums` 用于元数据，整体字阶由 `--p-scale` 驱动（用户确认）。
- 形状与阴影：控件胶囊圆角 999px，画册卡片 16px，列表项 14px，缩略图与引用块 12px；阴影一律使用低透明度暖色或青竹色叠加，不用死灰投影（Agent 推断）。
- 文章列表项边界：固定三行带缩略图结构，长标题最多两行截断，无图文章横向铺满不留空框，未读、已读、选中、键盘焦点四态须同时通过字重、圆点或边框区分，不只靠颜色（Agent 推断）。
- 动效与手感：高频阅读操作（切文章、j/k 导航、星标、已读）使用短促 snap 反馈与按下缩放 0.97 且可随时打断；浮层与命令面板用 glide 从触发位置 0.95 起步且关闭比打开快 30% 至 40%；4 秒吸气、2 秒屏息、6 秒呼气的 12 秒呼吸循环全站最多留 1 处，仅用于欢迎页或清空态的悬浮灯笼（Agent 推断）。

## 可用组件与稳定区块 / Components & Region Hooks

- 组件底座：Tailwind CSS v4 搭配官方 CLI 按需引入的 shadcn 组件（三栏可拖拽容器、命令面板、弹窗、表单），顶部栏与悬浮控件叠加 Glisse 液态玻璃（用户确认）。
- 稳定区块契约：前端界面保留 `data-lantern-region="sidebar"`、`data-lantern-region="timeline"`、`data-lantern-region="reader"`、`data-lantern-region="toolbar"` 与 `data-lantern-region="controls"`，供 Obsidian 风格样式片段定位（用户确认）。

## 三层开放定制与无障碍底线 / Customization & Accessibility

- 第 1 层可视化调参（Stage 1）：中国色预设、明暗模式、玻璃模糊与通透、字阶 `--p-scale` 及正文体切换（现代无衬线、宋体、霞鹜文楷）（用户确认）。
- 第 2 层样式片段（Stage 1）：Obsidian 式逐个开关的全界面 CSS 片段，支持实时预览、保存剥离 HTML 标签与 `?safe_mode=1` 一键兜底（用户确认）。
- 第 3 层主题包（Stage 2）：可分享主题包，导入前校验体积上限与 URL 协议白名单（用户确认）。
- 无障碍底线：全部正文与辅助文字在真实渲染背景上达到 WCAG AA 4.5:1（延续 `prototype/contrast.py` 实测标准）；完整响应 `prefers-reduced-motion`、`prefers-reduced-transparency` 与 `prefers-contrast: more`（用户确认）。

## 不要做 / Do Not

- 禁止在界面、插画或阴影中使用纯黑 `#000000`、纯白 `#FFFFFF` 或死灰 `#808080`（用户确认）。
- 禁止把 400 至 800ms 慢转场或持续循环动画套到高频阅读操作上（Agent 推断）。
- 禁止在三栏工作区上下叠加品牌行与工具栏两层头部（Agent 推断）。
- 禁止在主标题上方放置大写英文眉标，禁止在平面卡片上同时叠加 1px 边框与厚重投影（用户确认）。
- 禁止打包 10MB 以上全量中文字体阻塞首屏，生产环境按 unicode-range 分片或优先系统优质字体（用户确认）。
