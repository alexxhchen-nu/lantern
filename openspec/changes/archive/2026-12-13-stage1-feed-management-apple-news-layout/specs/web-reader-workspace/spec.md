# Spec Delta: web-reader-workspace

## MODIFIED Requirements

### Requirement: Centered reader three-pane layout with floating reader dock
The web reader workspace SHALL present a balanced three-pane desktop layout (`18%` left `sidebar`, `56%` centered `reader`, `26%` right `timeline`) with publisher-first article headers (clickable channel badge above `Cal Sans` headline and `0.5px` hairline metadata) plus a floating `toolbar` dock with an overflow (`...`) menu for Copy Link, Go to Channel, and Unfollow.

#### Scenario: Desktop centered-reader workspace renders with borderless chrome
- **GIVEN** the user has at least one active subscription
- **WHEN** the desktop web reader loads at a wide viewport
- **THEN** a balanced three-pane resizable layout renders with `sidebar` on the left, `reader` centered with publisher navigation above the headline, `timeline` queue on the right, and a floating `toolbar` dock at the bottom-center of the reader including an overflow menu (`...`)
- **AND** all stable region hooks (`toolbar`, `sidebar`, `timeline`, `reader`, and `controls` when opened) are present for CSS snippet targeting

## ADDED Requirements

### Requirement: Sidebar feed management, collapsible groups, and two-step unsubscribe
侧栏 SHALL 在「我的天幕」提供「管理 / 完成」切换与「导出 OPML」入口，支持折叠分组、新建/重命名/删除分组、为订阅源重命名或调整分组、单源刷新，以及两步确认退订（点击「取消订阅」后需点击「确认退订」才级联删除订阅与文章）。

#### Scenario: Managing groups, renaming a feed, refreshing one feed, and two-step unsubscribing
- **GIVEN** 侧栏展示了用户的分组与订阅源列表
- **WHEN** 用户进入「管理」模式新建分组并重命名或调整某订阅源，随后对其点击「取消订阅」与「确认退订」
- **THEN** 新分组与订阅更改立即生效并持久化；首次点击「取消订阅」仅展示确认态而不删数据，点击「确认退订」后该源及其文章才从侧栏与时间线移除

#### Scenario: Reader dock overflow menu provides Copy Link, Go to Channel, and two-step Unfollow
- **GIVEN** 用户正在阅读某订阅源的文章
- **WHEN** 用户打开阅读器底部悬浮胶囊的 `...` 更多菜单并选择「前往所属订阅源」或通过二次确认退订该源
- **THEN** 点击「前往所属订阅源」将侧栏与时间线切换到该源视图；选择「取消订阅该源」并确认后删除该订阅并切回其余可用视图
