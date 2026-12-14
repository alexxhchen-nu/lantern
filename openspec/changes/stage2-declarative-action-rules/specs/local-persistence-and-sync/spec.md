# Spec Delta: local-persistence-and-sync

## ADDED Requirements

### Requirement: Lossless Dexie v3 persistence for declarative action rules
存储与工作区状态层 MUST 在 Dexie schema v3 升级中新增 `actionRules` 表（索引 `id, enabled, sortOrder`）而不丢失现有 v2 `groups`、`feeds`、`articles` 与 `snippets` 数据，支持规则的读取、创建、更新、启停切换、删除与刷新入库前的自动求值；当删除订阅源或分组时，既有文章的手动状态继续完整保留，规则列表不因源或分组删除而抛出异常。

#### Scenario: Existing workspace data survives Dexie v2 to v3 migration and persists action rules
- **GIVEN** 本地 Dexie v2 数据库已存有订阅源、已加星标/已归档文章及样式片段
- **WHEN** 应用以 Dexie v3 打开数据库并新增一条启用的 `ActionRule`，随后重新挂载工作区完成水合
- **THEN** 原有订阅、文章阅读状态与样式片段全部完整保留，新增的 `ActionRule` 在水合后自动恢复并参与后续刷新入库求值
