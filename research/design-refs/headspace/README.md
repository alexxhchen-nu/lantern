# Headspace 设计语言参考 / Headspace Design Reference

本目录保存通过 `designlang` 从 `https://www.headspace.com` 抽取的公开样式与动效参考，以及 Blake Crosley 的 [Headspace：为宁静而设计](https://blakecrosley.com/zh-Hans/guides/design/headspace) 专题拆解笔记（仅作视觉调研与交互节奏借鉴，并非 Lantern 最终品牌资产）。

Reference extraction from `https://www.headspace.com` via `designlang`, paired with design-system notes from Blake Crosley's Headspace guide, stored under `research/` for visual pacing, warm-neutral color discipline, breathing cadence, and calm onboarding inspiration.

## 收录文件 / Files

- [`headspace-com-DESIGN.md`](headspace-com-DESIGN.md) — 色彩、字体、间距、圆角与无障碍实测报告
- [`headspace-com-visual-dna.json`](headspace-com-visual-dna.json) — 材质、圆角与背景规律摘要
- [`headspace-com-motion-tokens.json`](headspace-com-motion-tokens.json) — 动效时长与缓动曲线参考
- [`headspace-com-shadcn-theme.css`](headspace-com-shadcn-theme.css) — shadcn/ui 主题变量参考

## 宁静设计 5 条核心规律与 Lantern 映射 / 5 Calm-Design Rules Mapped to Lantern

来源 / Source: [Blake Crosley — Headspace: Designing for Calm](https://blakecrosley.com/zh-Hans/guides/design/headspace)

1. **色彩三禁令 / No Pure Black, Pure White, or Dead Gray**
   - 禁 `#000000`、`#FFFFFF`、`#808080`；暖白基底（`#FFF8F0`）配带色相的半透明暖调阴影（如 `rgba(244, 125, 49, 0.12)`）。
   - **Lantern 映射**：与宣纸象牙白 `#fffef8`、`zhongguose` 矿物墨（`#171615` / `#343336`）完全同源；卡片、浮层与插画阴影改用低透明度暖色/青竹色叠加，避免死灰投影。
2. **极简圆润角色法 / Rounded Minimal Character System**
   - 全圆角无尖角，面孔仅「两颗圆点眼睛 + 一条弧线微笑」（无鼻/耳/齿），角色永远在做一件安静的事（坐着、漂浮着）。
   - **Lantern 映射**：定调极简现代新国风「悬浮纸灯笼」视觉主角（温和漂浮、极简豆豆眼微笑、无传统红金流苏堆砌）。
3. **慢节奏与生理呼吸动效 / Slow Decelerated Motion & 4-2-6 Breathing**
   - 情绪型转场拉慢至 400–800ms 并强化减速；引导呼吸采用 4s 吸气 + 2s 屏息 + 6s 呼气（12s 周期）；完成反馈用 1s 轻柔过冲（`1.02 -> 1.0`），拒绝彩纸与焦虑红点。
   - **Lantern 映射**：仅在欢迎页/清空态的悬浮灯笼使用单处 4-2-6 呼吸光晕（严格遵循 `prefers-reduced-motion`）；高频阅读操作（切文章、j/k、星标）须遵守 `oil-motion-effect` 短快反馈原则，不把慢转场套到高频操作上。
4. **1–2 次点击直达内容 / 1–2 Clicks to Content**
   - 面向焦虑或初次接触的用户不做复杂资料库菜单，把首屏做成安静的私人管家。
   - **Lantern 映射**：零术语双入口欢迎画册卡（一键精选书单直达阅读 + OPML/链接导入给老用户）。
5. **情境化夜间阅读规则 / Context-Aware Night & Sleep Mode**
   - 夜间模式使用低对比暖色文字、极慢环境微动、大触控目标（最小 80px 级），且不制造转化焦虑。
   - **Lantern 映射**：沉淀为 Lantern 夜间阅读模式（Layer 1 暗色预设）与睡前轻阅读规范。
