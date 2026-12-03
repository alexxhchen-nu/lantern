# Proposal: Stage 1 In-App Home Sky（应用内「首页 / 今日天幕」画册总览）

## Why

用户拥有订阅源后，每次打开 Lantern 并不总是立刻一头扎进单篇长文，而是希望先有一个安静、宽阔的「首页 / 今日天幕」纵览今天升上来的所有内容，再挑选感兴趣的文章进入居中阅读器。

Readers with subscriptions benefit from a calm editorial Home overview ("今日天幕") before diving into single-article reading, inspired by The New Yorker's vertical-hairline editorial grid and Serus's clean typographic cards on pure white textured cotton paper.

## What Changes

- **侧栏首位新增「首页」视图**：在左侧轻导航顶部加入 `首页（今日天幕）` 入口，作为拥有订阅后可随时切换的总览屏（并保留 `全部未读`、`今日精选`、`朱印收藏`）。
- **纯白多列画册总览（The New Yorker × Serus）**：首页占据右侧主画布，顶部点缀透明底素宣灯笼徽标与平静问候（无占位大口号），下方提供「画册多列（New Yorker 竖细线栏）」与「卡片网格（Serus 柔灰卡）」以及「极简列表」三种布局切换，默认隐藏文章封面图（可按需开启）。
- **丝滑切入居中阅读器**：在首页点击任意一盏灯（文章），立即进入居中三栏阅读器并定位到该文章，支持一键返回「首页」继续纵览，动效遵循 `oil-motion-effect` `flow`/`snap` 弹簧手感。

## Capabilities

### New Capabilities
- `home-sky-overview`: 应用内「首页 / 今日天幕」纯白多列画册总览，支持多列/卡片/列表视图切换、默认无封面阅读与一键切入居中阅读器。

### Modified Capabilities
<!-- None -->

## Impact

- **受影响包与应用**：`packages/app-state`（扩展 `SmartView` 支持 `"home"` 与首页布局偏好 `HomeLayout`）与 `apps/web`（新增 `HomeSkyView.tsx` 组件、接线侧栏入口与命令面板跳转、补充 Vitest OpenSpec 场景测试）。
- **不涉及范围**：不包含对外营销官网落地页（如有需要由独立变更实现）。
