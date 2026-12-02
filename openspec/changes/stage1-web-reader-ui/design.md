# Design: Stage 1 Web Reader UI

## Context / 上下文

详见 [proposal.md](proposal.md)。当前 `apps/web` 已具备 Stage 1 骨架（React 19 + Vite + Tailwind CSS v4 + `shadcn/ui` Button + `glisse` `SegmentedControl` + `SnippetHost` + `tokens.css`）。视觉规范见 [DESIGN.md](../../../DESIGN.md)，品牌哲学见 [docs/brand-philosophy.md](../../../docs/brand-philosophy.md)，标杆交互参考自 Mobbin 核验的 Reeder 5、Matter、Substack 与 Quartz。

## Goals / Non-Goals / 目标与非目标

**Goals:**
- 将 `apps/web` 升级为纯白棉纸微肌理、无框线组件的居中三栏阅读器（左轻导航 + 中央 39rem 主阅读画布与底部悬浮磨砂胶囊 + 右侧无框排版文章队列），含快捷键、命令面板、精选书单与 OPML 导入、清空态及排版/CSS 片段控制。
- 底层完整保留 `--lantern-*` 语义变量架构，本阶段暂缓多色主题切换器 UI，先把唯一纯白默认质感打磨到位。
- 严格落实 `oil-motion-effect` 手感分层：高频操作短快可打断（`snap`），浮层从触发处展开且关闭快 30%–40%（`glide`），4-2-6 呼吸动画全站仅保留 1 处（清空态独灯）。

**Non-Goals:**
- 不在本变更中实现真实远程 RSS 网络抓源代理调用（沿用 `LanternPorts` 与本地 Dexie / 精选样例数据，抓源由后续独立变更接入）。
- 不在本变更中制作多套彩色主题切换面板或暗色夜间主题终稿（留待纯白基础组件体验定型后接入 Layer 1）。

## Decisions / 关键技术决策

1. **三栏拖拽与弹层组件（`shadcn/ui` 按需 CLI + `glisse` 液态玻璃）**
   - 决策：通过官方 `npx shadcn@latest add` 引入 `resizable`（`react-resizable-panels`）、`dialog`、`command`（`cmdk`）、`input`、`switch`，顶栏分段切换与浮层控制滑块使用 `glisse`。
   - 备选方案：手写拖拽分栏与手写弹窗。放弃原因：焦点陷阱、键盘可达性与拖拽边界维护成本高。
2. **三预设中国色切换机制（`data-lantern-preset` 属性驱动）**
   - 决策：在 `apps/web/src/styles/tokens.css` 中定义 `:root[data-lantern-preset="ivory" | "celadon" | "bamboo"]`，统一覆盖 `--lantern-*` 语义令牌并自动桥接到 `--background`、`--foreground`、`--primary`、`--lg-fill`。
   - 备选方案：在 JS 内联逐个写 style。放弃原因：破坏 Obsidian 风格第 2 层 CSS 片段的层叠可预测性。
3. **品牌静态画册资产落盘**
   - 决策：将两张原创定稿图（素宣独灯与素宣纯净三灯组）压缩优化为轻量 WebP/JPG 后放入 `apps/web/public/brand/`，通过 `loading="eager"` 与固定宽高比渲染，避免首屏抖动。
4. **纯逻辑状态留在 `packages/app-state`**
   - 决策：文章筛选、已读/星标切换、键盘上下篇定位、精选书单加载与主题偏好状态全部抽成无 DOM hook 放在 `packages/app-state`，确保 Stage 2 移动端/桌面端直接复用。

## Risks / Trade-offs / 风险与权衡

- **[jsdom 对 `glisse` / `ResizeObserver` 兼容性]** → 延续 `apps/web/src/test-setup.ts` 中的 2D Canvas 与 `ResizeObserver` stub，并为所有 OpenSpec 场景编写可运行 Vitest 检查。
- **[自定义 CSS 片段破坏可读性或锁死界面]** → 保留 `SnippetHost` 的 HTML 标签剥离与 `?safe_mode=1` 紧急逃生通道，并在 UI 明确展示安全模式提示条。
- **[中文字体体积过大拖慢首屏]** → 仅通过系统优质字体回退 + Google Fonts `display=swap` 按需分片加载，不将 10MB+ 中文字体打入静态包。
