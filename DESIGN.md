# Lantern 设计规范 / Design System

更新：2026-12-13 · 架构依据：[ADR-0004](docs/adr/0004-theme-and-design-system.md) · 品牌哲学：[孔明灯哲学](docs/brand-philosophy.md)

## 方向 / Direction

- 阶段 1 默认视觉与 iOS 端（`lantern-ios`）对齐为「现代博物（Modern Museum）」：纯白 `#ffffff` 画布叠加极细棉质宣纸微肌理、藏蓝墨阶（`#22356f` / `#596893` / `#edeff3`）与 0.5px 极细线秩序；底层完整保留 `--lantern-*` 三层语义变量架构与官方中国色预设（用户确认）。
- 桌面三栏采用 `18% / 56% / 26%` 舒展居中配比（「左轻导航 + 中央 39rem 主阅读画布 + 右侧无框排版文章队列」；首页 `18% / 82%`），取消切屏通栏顶条；首页「今日天幕」采用 Apple News 式左对齐刊头（含 `tabular-nums` 本地日期与 `0.5px` 极细线）及头条 Lead Story 主次层级；高频阅读操作与 `...` 更多菜单收进正文底部中央的半透明悬浮磨砂胶囊（用户确认）。
- 视觉主角锁定 2 张无表情浅色原创画册图：素宣纯净三灯组（欢迎页）与素宣独灯（清空态），去除传统流苏与内嵌杂物（用户确认）。
- 官方品牌标识定案为 **方向 F · 宋韵折纸天灯（Neo-Song Minimalism）**：深靛青 `#0e1428` 月晕底面上托起柔和透光的宣纸竹骨孔明灯与一点朱砂正红焰火 `#c83226`（无流苏），主视觉母板存档于 [`docs/brand/lantern-vi-master-f.jpg`](docs/brand/lantern-vi-master-f.jpg)，矢量标识与浏览器图标同步落地于 [`apps/web/public/favicon.svg`](apps/web/public/favicon.svg) 与 [`LanternMark`](apps/web/src/components/LanternMark.tsx)（用户确认）。

## 品牌资产（不动）/ Brand Assets

- 默认「现代博物」与藏蓝基准：浅色画布 `#ffffff`（配极细棉纸微颗粒层）、柔和侧栏 `#edeff3`、藏蓝主墨/标题/正文/主按钮 `#22356f`、辅助墨 `#596893`、0.5px 极细线 `rgba(34, 53, 111, 0.10)`、朱砂正红 `--lantern-seal` `#c83226`（`5.33:1` WCAG AA，严格限用于未读小圆点、星标图章与侧栏激活态，不用于正文或归档按钮）；深色画布 `#0e1428`（无 `#000000`）、浅层 `#151d36`、奶白主墨 `#f9f5eb`、辅助墨 `#989fb3`、提亮朱砂焰红 `#f05445`（`5.27:1` WCAG AA），原始变量定义于 `apps/web/src/styles/tokens.css`（用户确认）。
- 现代博物 + 中国色预设与明暗架构（阶段 1 第 1 层已解锁，通过 `data-lantern-preset` 与 `data-lantern-theme` 驱动）：默认 `museum` 现代博物，完整保留 `cotton` 素宣纯白、`ivory` 宣纸象牙白、`celadon` 天青月白、`bamboo` 竹月藕荷及对应深色方案，共 5 套预设 10 组配色满足文本 WCAG AA `>= 4.5:1`（用户确认）。
- 中英混排字体系统（方案 A 定案，对齐 `lantern-ios`）：展示与标题采用自托管单字重 `Cal Sans` SemiBold（`apps/web/public/fonts/CalSans-SemiBold.ttf`，SIL OFL 1.1）+ `Noto Sans SC` / `PingFang SC`（`font-synthesis-weight: none` 禁用伪粗体，靠字阶、字距与墨色拉层级）；正文与 UI 提供「现代博物（`Inter` 400 + 思源黑体）」「宋韵画册（`Newsreader` + 思源宋体）」「温润文楷（霞鹜文楷 / 楷体回退）」三档，代码与 `rsshub://` 路由用 `JetBrains Mono`，不打包 >10MB 全量中文字体阻塞首屏（用户确认）。

## 领域边界 / Domain Split

- 欢迎页与收件箱清空态：纯白棉纸宽留白、素宣三灯组或独灯、极细横线书单列表与 1 至 2 次点击直达内容，消除新手决策疲劳（用户确认）。
- 三栏居中阅读工作区与订阅管理：三栏全高直通顶部（`18% / 56% / 26%`），侧栏「我的天幕」支持可折叠分组、「管理 / 完成」模式（新建/重命名/删除分组、单源刷新、改名、分组调整与「取消订阅 → 确认退订」两步防误删）及 OPML 2.0 导出（保留 `rsshub://`）；阅读头部突出可点击发布者渠道芯片，右侧队列使用 `py-4` 舒展极细横线排版行（用户确认）。
- 声明式降噪规则（Stage 2A）：侧栏底部与命令面板 `⌘K` 提供 [`ActionRulesDialog`](apps/web/src/components/ActionRulesDialog.tsx)（纯白弹窗 + `0.5px` 细线 + 朱砂正红激活态），支持本地按范围与条件预览命中篇数、自动处置新入库文章，绝不覆盖既有人工阅读/星标/归档决定（用户确认）。

## 语义角色 / Semantic Roles

令牌与数值统一维护于 `apps/web/src/styles/tokens.css`，跨 shadcn 与 Glisse 映射：

- 表面与色彩：`--lantern-canvas` 作纯白/深海靛主画布，`--lantern-surface-soft` 用于极轻侧栏与柔和选中衬底，`--lantern-seal`（朱砂正红 `#c83226` / 深色 `#f05445`）严格限用于未读圆点、星标图章与品牌方印，其余界面与归档按钮保持主墨克制（用户确认）。
- 文字与排版：`--lantern-ink-title` 用于标题（`Cal Sans` 单字重 `600`、`text-wrap: balance`，字距 `-0.015em`），`--lantern-ink-body` 用于左对齐正文（行高 1.85–1.95、黄金行宽 39rem、`text-wrap: pretty` 与标点轻微挤压 `text-spacing-trim: space-all`），`--lantern-ink-muted` 与等宽数字 `tabular-nums` 用于元数据，整体字阶由 `--p-scale` 驱动（用户确认）。
- 无框组件与微肌理：用 `0.5px` 极细线与极轻灰底替代粗描边与方框卡片；悬浮磨砂胶囊圆角 999px，画册图与缩略图圆角 12px 至 16px；棉纸微颗粒层仅作非交互物理质感叠加（Agent 推断）。
- 文章队列行边界与归档：保留三行信息结构与 `0.5px` 分割线，长标题两行截断且行高 1.46；关闭封面时无图文章全宽铺满，开启封面且无缩略图时右侧显示 `52px × 52px` 首字母线框方块（`0.5px` 18% 主墨描边、`rounded-[3px]`）；未读、已读、选中、键盘焦点四态通过 `6px` `--lantern-seal` 左侧圆点、字重、衬底与焦点环区分；支持浮栏、列表按钮与非输入框快捷键 `e` 归档（已归档仅保留在「星标」视图中已加星标的条目）（用户确认）。
- 动效、微交互图标与手感：切页、切文章与行点击采用克制淡入与色彩反馈，不做全站缩放晃动（tremble）或错拍抖动；`.lantern-icon-snap` 仅做轻微平滑悬停缩放，弹跳微动（`.lantern-pop`）严格留给星标/已读等高情绪瞬间，4-2-6 呼吸微动全站最多留 1 处（清空态独灯），零 `transition-all` 并完整响应 `prefers-reduced-motion`（用户确认）。
- 订阅源图标与状态表达：使用 [`FeedLogo`](apps/web/src/components/FeedLogo.tsx) 按公开域名自动解析站点 Favicon，并在内网/占位域名或加载失败时无痕退回现代博物首字方印（`0.5px` 极细边框）；首页卡片页脚用 `CircleDot`、`CheckCircle2` 与 `BookOpen` 区分未读、已读与阅读引导（Agent 推断）。

## 可用组件与稳定区块 / Components & Region Hooks

- 组件底座：Tailwind CSS v4 搭配官方 CLI 按需引入的 shadcn 组件（三栏可拖拽容器、命令面板、弹窗、表单），底部悬浮操作胶囊与控制项叠加 Glisse 液态玻璃（用户确认）。
- 稳定区块契约：前端界面保留 `data-lantern-region="sidebar"`、`data-lantern-region="timeline"`、`data-lantern-region="reader"`、`data-lantern-region="toolbar"` 与 `data-lantern-region="controls"`，供后续 Obsidian 风格样式片段定位（用户确认）。

## 开放定制与无障碍底线 / Customization & Accessibility

- 阶段 1 已完整打通第 1 层外观控制（`museum` 现代博物默认 + 4 套中国色预设、浅/深/跟随系统、液态玻璃模糊与通透度及系统降级回退、字阶 `--p-scale`、3 档正文体切换、行宽 `--lantern-measure`、隐藏未读角标）与第 2 层 Obsidian 风格 CSS 片段（实时预览、保存剥离 HTML 标签、`?safe_mode=1` 兜底），第 3 层主题包留待阶段 2（用户确认）。
- 无障碍底线：全部正文与辅助文字在真实渲染背景上达到 WCAG AA 4.5:1（延续 `prototype/contrast.py` 实测标准）；完整响应 `prefers-reduced-motion`、`prefers-reduced-transparency` 与 `prefers-contrast: more`（用户确认）。

## 不要做 / Do Not

- 禁止新增脱离现代博物/中国色节制与 WCAG AA 4.5:1 底线的高饱和主题皮肤，始终保持克制馆藏纸面与藏蓝墨阶作为默认首屏质感（用户确认）。
- 禁止在三栏工作区使用切屏通栏厚顶条、粗糙灰盒子卡片或厚重描边按钮（用户确认）。
- 禁止把 400 至 800ms 慢转场或持续循环动画套到高频阅读操作上（Agent 推断）。
- 禁止在主标题上方放置大写英文眉标，禁止打包 10MB 以上全量中文字体阻塞首屏（用户确认）。
