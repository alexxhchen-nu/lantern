# web-reader-workspace Specification

## Purpose

TBD - created by archiving change stage1-web-reader-ui. Update Purpose after archive.

## Requirements

### Requirement: Centered reader three-pane layout with floating reader dock
The web reader workspace SHALL present a balanced three-pane desktop layout (`18%` left `sidebar`, `56%` centered `reader`, `26%` right `timeline`) with publisher-first article headers (clickable channel badge above `Cal Sans` headline and `0.5px` hairline metadata) plus a floating `toolbar` dock with an overflow (`...`) menu for Copy Link, Go to Channel, and Unfollow.

#### Scenario: Desktop centered-reader workspace renders with borderless chrome
- **GIVEN** the user has at least one active subscription
- **WHEN** the desktop web reader loads at a wide viewport
- **THEN** a balanced three-pane resizable layout renders with `sidebar` on the left, `reader` centered with publisher navigation above the headline, `timeline` queue on the right, and a floating `toolbar` dock at the bottom-center of the reader including an overflow menu (`...`)
- **AND** all stable region hooks (`toolbar`, `sidebar`, `timeline`, `reader`, and `controls` when opened) are present for CSS snippet targeting

### Requirement: Three-line thumbnail article rows with four-state distinction
Each timeline row MUST preserve a three-line structure separated by `0.5px` hairlines: when covers are enabled without a thumbnail, the row renders a `0.5px`-bordered initial-letter monogram tile; when covers are disabled, rows expand full width without blank boxes; and unread, read, selected, and focused states SHALL remain non-color distinguishable with `--lantern-seal` unread dots.

#### Scenario: Article row without thumbnail expands cleanly
- **GIVEN** an article in the timeline has no thumbnail image and cover previews (`showCovers`) are disabled
- **WHEN** the timeline renders that article row
- **THEN** the title and summary text occupy the full row width without rendering a blank placeholder box

#### Scenario: Article row renders initial monogram tile when covers are enabled without thumbnail
- **GIVEN** cover previews (`showCovers`) are enabled and an article has no thumbnail image
- **WHEN** the timeline renders that article row
- **THEN** the row displays a crisp `0.5px`-bordered monogram tile (`2px`–`4px` corner radius) containing the uppercase first letter, digit, or CJK character of the title instead of an empty placeholder box

#### Scenario: Unread, read, selected, and focused states are non-color distinguishable
- **GIVEN** the timeline displays unread and read articles
- **WHEN** the user selects an article or moves keyboard focus to it
- **THEN** unread items display an accent (`--lantern-seal`) unread indicator dot and heavier title contrast, read items dim and remove the unread indicator, the selected row shows a distinct surface and contrast, and keyboard focus displays a visible focus ring

### Requirement: Keyboard-first reading navigation and command palette
The reader workspace SHALL support single-key reading shortcuts (`j` next article, `k` previous article, `s` toggle star seal, `m` toggle read/unread, `o` open original link) and a command palette (`Cmd+K` / `Ctrl+K`) when focus is not inside a text input.

#### Scenario: Navigating and starring with keyboard shortcuts
- **GIVEN** the user is viewing a timeline with multiple articles and focus is not in an input field
- **WHEN** the user presses `j` followed by `s` and `m`
- **THEN** selection advances to the next article, its star seal toggles immediately, and its read state toggles immediately without blocking on animations

#### Scenario: Opening command palette via keyboard
- **GIVEN** the user is in the reader workspace
- **WHEN** the user presses `Ctrl+K` or `Cmd+K`
- **THEN** the command palette dialog opens with search input focused and allows switching views, opening settings, or jumping to feeds

### Requirement: Calm reading canvas with optional unread badge hiding
The reading pane MUST constrain prose to a comfortable reading measure (39rem), never place an uppercase eyebrow/kicker directly above the main heading, and SHALL allow hiding numeric unread count badges globally to reduce reading anxiety.

#### Scenario: Hiding unread count badges in calm mode
- **GIVEN** the sidebar displays numeric unread counts next to views and feeds
- **WHEN** the user enables the hide-unread-badges toggle in settings
- **THEN** numeric unread counts are hidden across the sidebar while unread indicators inside article rows remain functional

### Requirement: Article archiving and starred-archive visibility
系统 SHALL 支持通过阅读器悬浮操作栏、列表操作与非输入框快捷键 `e` 切换文章归档（控件使用主墨色而非陶土红）；已归档文章 MUST 离开「全部」「未读」「今日」、单订阅时间线与搜索结果，而同时已星标的归档文章 MUST 保留在「星标」视图中。

#### Scenario: Archiving removes an article from main queues and search while keeping starred items in Starred
- **GIVEN** an article is marked as starred (`isStarred: true`) and visible in the feed timeline and search results
- **WHEN** the user archives the article via the floating reader dock button or keyboard shortcut `e`
- **THEN** the article immediately disappears from the feed timeline, `all`, `unread`, and search results
- **AND** switching to the `starred` view still displays that archived article and allows unarchiving it back into regular feeds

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
