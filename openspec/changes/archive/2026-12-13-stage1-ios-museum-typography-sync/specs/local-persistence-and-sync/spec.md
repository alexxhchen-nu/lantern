# Spec Delta: local-persistence-and-sync

## MODIFIED Requirements

### Requirement: Lossless storage persistence and Dexie hydration
存储与状态层 MUST 支持订阅级联删除、片段删除及保留既有 `isRead`/`isStarred`/`isArchived` 的无损入库（缺失 `isArchived` 的既有本地记录视为 `false`），启动时异步水合并暴露 `isHydrated` 避免闪现欢迎页，且写穿所有用户改动。

Storage and state SHALL support cascade feed deletion, snippet deletion, lossless article upserts preserving `isRead`/`isStarred`/`isArchived` (treating legacy records missing `isArchived` as `false`), async startup hydration with `isHydrated`, and write-through persistence.

#### Scenario: Reading state and snippets survive workspace remount
- **GIVEN** 用户导入了订阅源并将某篇文章标记为已读、星标与归档，同时添加了一条启用中的 CSS 片段
- **WHEN** 应用重新挂载并从本地存储完成水合
- **THEN** 订阅、文章列表、该文章的已读/星标/归档状态以及 CSS 片段完整恢复，且水合过程中不闪现首次欢迎画册

#### Scenario: Re-fetching existing articles preserves read and star states
- **GIVEN** 本地存储已存在某篇文章且用户已将其设为 `isRead: true`、`isStarred: true` 与 `isArchived: true`
- **WHEN** 订阅刷新再次拉取并写入包含同一文章 `id`（默认未读未星标未归档）的解析结果
- **THEN** 存储中的该文章依然保持 `isRead: true`、`isStarred: true` 与 `isArchived: true`
