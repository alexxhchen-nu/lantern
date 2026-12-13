# Spec Delta: web-reader-workspace

## MODIFIED Requirements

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

## ADDED Requirements

### Requirement: Article archiving and starred-archive visibility
系统 SHALL 支持通过阅读器悬浮操作栏、列表操作与非输入框快捷键 `e` 切换文章归档（控件使用主墨色而非陶土红）；已归档文章 MUST 离开「全部」「未读」「今日」、单订阅时间线与搜索结果，而同时已星标的归档文章 MUST 保留在「星标」视图中。

#### Scenario: Archiving removes an article from main queues and search while keeping starred items in Starred
- **GIVEN** an article is marked as starred (`isStarred: true`) and visible in the feed timeline and search results
- **WHEN** the user archives the article via the floating reader dock button or keyboard shortcut `e`
- **THEN** the article immediately disappears from the feed timeline, `all`, `unread`, and search results
- **AND** switching to the `starred` view still displays that archived article and allows unarchiving it back into regular feeds
