# Design: Stage 1 In-App Home Sky

## Context

详见 [proposal.md](proposal.md)。当前 `apps/web` 已具备纯白棉纸微肌理居中三栏阅读器、透明底素宣灯笼素材、`oil-motion-effect` 弹簧令牌与默认隐藏封面的右侧列表/卡片队列。

## Goals / Non-Goals

**Goals:**
- 在左侧导航首位提供「首页」总览，借鉴 The New Yorker 竖细线多列杂志栏与 Serus 柔和卡片语法，在纯白棉纸上提供高扫读效率且极具呼吸感的每日总览。
- 首页与居中阅读器共享同一套 `useLanternWorkspace` 状态（`showCovers`、已读/星标、订阅源列表），不重复造状态源。

**Non-Goals:**
- 不做对外营销官网落地页（无价格表、无 Hero 广告口号）。
- 不在本变更中接入远程抓源网络请求。

## Decisions

1. **导航模式（`SmartView` 增加 `"home"`）**
   - 决策：将 `"home"` 作为 `SmartView` 之一，侧栏首位显示「首页」。当 `view === "home"` 时，左侧保留安静导航栏，右侧整块宽画布渲染 `HomeSkyView`（收起右侧文章队列，给多列画册留足横向呼吸空间）。
   - 备选方案：把首页塞在三栏中间。放弃原因：三栏中间宽度不足以舒展 3–4 列 The New Yorker 杂志栏。
2. **首页三布局（`editorial` 竖细线杂志栏 / `card` Serus 卡片网格 / `list` 紧凑清单）**
   - 决策：默认采用 `editorial`（3 列竖细线分隔，朱墙红来源眉标 + Newsreader/思源宋体标题 + 简洁摘要 + 作者/相对时间），支持一键切到 `card` 或 `list`，默认 `showCovers = false`。
3. **透明灯笼徽标**
   - 决策：首页顶部居中或左对齐点缀极轻尺寸的透明底 `lantern-solitary.webp`（约 44px–56px），零矩形边框阴影，与纯白棉纸融为一体。

## Risks / Trade-offs

- **[窄屏 390px 多列挤压]** → `editorial` 与 `card` 网格在移动端自动回落单列（`grid-cols-1 md:grid-cols-2 xl:grid-cols-3`），竖细线仅在 `md:` 及以上启用。
