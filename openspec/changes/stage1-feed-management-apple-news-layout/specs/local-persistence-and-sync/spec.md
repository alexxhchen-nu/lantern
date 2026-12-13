# Spec Delta: local-persistence-and-sync

## ADDED Requirements

### Requirement: Feed group persistence and OPML 2.0 export
存储与状态层 SHALL 支持订阅分组（`Group`）的增删改、将订阅归入或移出分组、在删除分组时仅置空所属订阅的 `groupId` 而不级联删除订阅与文章，并提供纯函数 OPML 2.0 导出（保留 `rsshub://` 原始地址与分组嵌套大纲，正确转义 XML 特殊字符）。

#### Scenario: Creating, renaming, and safely deleting a feed group
- **GIVEN** 工作区中存在若干订阅源及关联文章，其中两个源归属分组 `Design`
- **WHEN** 用户新建或重命名分组并将其中一个订阅源移出，随后删除该分组
- **THEN** 分组本身从持久化存储中移除，该分组下保留的订阅源 `groupId` 重置为 `null` 且其订阅与文章完整保留

#### Scenario: Exporting subscriptions generates OPML 2.0 preserving rsshub URLs and groups
- **GIVEN** 工作区存在已分组的 `rsshub://sspai/matrix` 订阅与未分组的 HTTP RSS 订阅
- **WHEN** 用户触发 OPML 导出
- **THEN** 系统生成合法 OPML 2.0 XML，包含转义后的分组嵌套 `<outline>` 与未分组 `<outline>`，且保留原始 `rsshub://sspai/matrix` 地址
