# Lantern 设计规范 / Design System

更新：2026-12-08 · 架构依据：[ADR-0004](docs/adr/0004-theme-and-design-system.md) · 品牌哲学：[孔明灯哲学](docs/brand-philosophy.md)

## 方向 / Direction

- 阶段 1 默认画布锁定为纯白 `#ffffff` 叠加极细棉质宣纸微肌理，呈现极净画册光感与无框线组件秩序；底层完整保留 `--lantern-*` 语义变量架构，确保后续多主题与自定义样式零重构接入（用户确认）。
- 桌面三栏采用「左轻导航 + 中央 39rem 主阅读画布 + 右侧无框排版文章队列」居中布局，取消切屏通栏顶条，高频阅读操作收进正文底部中央的半透明悬浮磨砂胶囊（用户确认）。
- 视觉主角锁定 2 张无表情浅色原创画册图：素宣纯净三灯组（欢迎页）与素宣独灯（清空态），去除传统流苏与内嵌杂物（用户确认）。

## 品牌资产（不动）/ Brand Assets

- 默认极净纯白与墨色基准：纯白 `#ffffff`（配极细棉纸微颗粒层）、轻灰白侧栏 `#fafafa`、墨色标题 `#141413`、正文墨 `#2e2e2d`、辅助灰 `#5c5c59`、朱墙印章 `#c41e3a`（星标/收藏），原始变量定义于 `apps/web/src/styles/tokens.css`（用户确认）。
- 官方中国色预设与明暗架构（阶段 1 第 1 层已解锁，通过 `data-lantern-preset` 与 `data-lantern-theme` 驱动）：默认 `cotton` 素宣纯白，内置 `ivory` 宣纸象牙白、`celadon` 天青月白、`bamboo` 竹月藕荷及对应矿物深色方案，全 8 组配色满足 WCAG AA `>= 4.5:1`（用户确认）。
- 默认中英混排（现代画报混搭）：标题用 Newsreader + Noto Serif SC，正文与 UI 用 Hedvig Letters Sans + DM Sans + Noto Sans SC，代码与 `rsshub://` 路由用 JetBrains Mono（用户确认）。

## 领域边界 / Domain Split

- 欢迎页与收件箱清空态：纯白棉纸宽留白、素宣三灯组或独灯、极细横线书单列表与 1 至 2 次点击直达内容，消除新手决策疲劳（用户确认）。
- 三栏居中阅读工作区：三栏全高直通顶部，中央正文始终为唯一视觉焦点，右侧队列使用极细横线无框排版行而非卡片盒子（用户确认）。

## 语义角色 / Semantic Roles

令牌与数值统一维护于 `apps/web/src/styles/tokens.css`，跨 shadcn 与 Glisse 映射：

- 表面与色彩：`--lantern-canvas` 作纯白主画布，`--lantern-surface-soft` 用于极轻侧栏与柔和选中衬底，`--lantern-seal` 仅用于朱印星标与品牌方印，其余界面保持克制黑白墨阶（用户确认）。
- 文字与排版：`--lantern-ink-title` 用于标题（`text-wrap: balance`，字距 -0.02em），`--lantern-ink-body` 用于正文（行高 1.88、黄金行宽 39rem、`text-wrap: pretty`），`--lantern-ink-muted` 与等宽数字 `tabular-nums` 用于元数据，整体字阶由 `--p-scale` 驱动（用户确认）。
- 无框组件与微肌理：用 1px 极淡细线与极轻灰底替代粗描边与方框卡片；悬浮磨砂胶囊圆角 999px，画册图与缩略图圆角 12px 至 16px；棉纸微颗粒层仅作非交互物理质感叠加（Agent 推断）。
- 文章队列行边界：保留三行信息结构，长标题两行截断且行高 1.46，无图文章横向铺满，未读、已读、选中、键盘焦点四态同时通过 5px 左侧圆点、字重、衬底与焦点环区分（Agent 推断）。
- 动效与手感：高频阅读操作（切文章、j/k 导航、星标、已读）使用短促 snap 反馈与按下缩放 0.97 且可随时打断；浮层与命令面板用 glide 从触发位置 0.95 起步且关闭快 30% 至 40%；4-2-6 呼吸微动全站最多留 1 处（清空态独灯）并完整响应 `prefers-reduced-motion`（Agent 推断）。

## 可用组件与稳定区块 / Components & Region Hooks

- 组件底座：Tailwind CSS v4 搭配官方 CLI 按需引入的 shadcn 组件（三栏可拖拽容器、命令面板、弹窗、表单），底部悬浮操作胶囊与控制项叠加 Glisse 液态玻璃（用户确认）。
- 稳定区块契约：前端界面保留 `data-lantern-region="sidebar"`、`data-lantern-region="timeline"`、`data-lantern-region="reader"`、`data-lantern-region="toolbar"` 与 `data-lantern-region="controls"`，供后续 Obsidian 风格样式片段定位（用户确认）。

## 开放定制与无障碍底线 / Customization & Accessibility

- 阶段 1 已完整打通第 1 层外观控制（素宣纯白默认 + 3 套中国色预设、浅/深/跟随系统、液态玻璃模糊与通透度及系统降级回退、字阶 `--p-scale`、正文体切换、行宽 `--lantern-measure`、隐藏未读角标）与第 2 层 Obsidian 风格 CSS 片段（实时预览、保存剥离 HTML 标签、`?safe_mode=1` 兜底），第 3 层主题包留待阶段 2（用户确认）。
- 无障碍底线：全部正文与辅助文字在真实渲染背景上达到 WCAG AA 4.5:1（延续 `prototype/contrast.py` 实测标准）；完整响应 `prefers-reduced-motion`、`prefers-reduced-transparency` 与 `prefers-contrast: more`（用户确认）。

## 不要做 / Do Not

- 禁止新增脱离中国色节制与 WCAG AA 4.5:1 底线的高饱和主题皮肤，始终保持素宣纯白棉纸作为默认首屏质感（用户确认）。
- 禁止在三栏工作区使用切屏通栏厚顶条、粗糙灰盒子卡片或厚重描边按钮（用户确认）。
- 禁止把 400 至 800ms 慢转场或持续循环动画套到高频阅读操作上（Agent 推断）。
- 禁止在主标题上方放置大写英文眉标，禁止打包 10MB 以上全量中文字体阻塞首屏（用户确认）。
