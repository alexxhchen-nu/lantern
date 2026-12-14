# Spec Delta: declarative-action-rules

## Purpose

提供 100% 本地优先、确定性且无需账号与云端的声明式文章降噪规则引擎：在订阅入库或用户显式预览/回溯时，按条件对文章自动执行已读、加星或归档处置，同时保护人工阅读状态与正则运行安全。Provides a local-first, deterministic declarative article triage rule engine that evaluates conditions safely and applies read/star/archive actions on newly ingested articles or explicit retroactive runs without overwriting manual user state.

## ADDED Requirements

### Requirement: Declarative rule condition matching and safe regex guard
系统 MUST 支持按规则范围（全局或指定 `feedIds` / `groupIds`）与匹配逻辑（`all` 全部满足 / `any` 任一满足）对文章 `title`、`summary`、`author`、`url` 字段执行 `contains`、`not_contains`、`starts_with`（默认大小写不敏感）与 `regex` 条件匹配；对于语法非法或超过 200 字符的 `regex` 模式，系统 MUST 在校验与求值阶段安全拒绝或跳过，不得抛出未捕获异常阻塞刷新流水线。

#### Scenario: Matching multi-condition rule filters promotional digest entries
- **GIVEN** 一条启用的规则限定作用于分组 `tech-news`，逻辑为 `all`，包含条件「`title` `contains` `Sponsored`」与「`author` `not_contains` `Editor`」
- **WHEN** 规则引擎对属于 `tech-news` 分组且标题为 `"Weekly Sponsored Tooling Roundup"`、作者为 `"Bot"` 的文章求值
- **THEN** 该文章命中此规则；而同组作者为 `"Editor"` 或标题不含 `Sponsored` 的文章不命中此规则

#### Scenario: Invalid or oversized regex condition fails safely without crashing ingest
- **GIVEN** 一条规则包含未闭合括号 `[abc` 或超过 200 字符的 `regex` 条件
- **WHEN** 系统校验该规则或在刷新流水线中对该规则求值
- **THEN** 校验函数返回可读错误且求值函数安全视为未命中，不抛出异常且不影响其余规则与订阅解析

### Requirement: Automatic ingest execution preserving existing manual state
在订阅刷新入库前，系统 MUST 仅对本地尚不存在的**新入库文章**按启用规则 `sortOrder` 顺序应用动作（`mark_read`、`star`、`archive`）；当同一篇既有文章（相同 `id`）在后续刷新中再次出现时，系统 MUST 保留用户既有 `isRead`、`isStarred` 与 `isArchived` 状态不被规则覆盖。

#### Scenario: New noisy articles are auto-archived on ingest while existing manual state stays intact
- **GIVEN** 工作区存在两条启用的规则：规则 1 对标题含 `Release Note` 的文章执行 `mark_read`，规则 2 对标题含 `[AD]` 的文章执行 `archive`；本地已存文章 `art-old` 已被用户手动设为 `isRead: false`、`isStarred: true`
- **WHEN** 刷新拉取到新文章 `art-new-1`（标题 `"v2.1 Release Note"`）、`art-new-2`（标题 `"[AD] Sponsor Post"`）以及已存在的 `art-old`
- **THEN** `art-new-1` 入库时即带有 `isRead: true`，`art-new-2` 入库时即带有 `isArchived: true`，而 `art-old` 依然维持 `isRead: false` 与 `isStarred: true`

### Requirement: Non-mutating dry-run preview and explicit retroactive apply
系统 MUST 提供纯只读试运行预览接口（返回匹配文章总数及代表性标题样本）而不改动任何持久化文章；仅当用户显式触发「立即应用到现有文章」操作时，才将对应规则动作写入匹配的已入库文章。

#### Scenario: Previewing a rule counts existing matches without modifying stored articles
- **GIVEN** 本地存储中有 3 篇标题含 `Weekly` 的未读文章
- **WHEN** 用户在规则编辑器中输入条件 `title contains Weekly` 并触发预览
- **THEN** 预览接口返回匹配数为 `3` 与对应样本标题，而数据库中这 3 篇文章的 `isRead`、`isStarred` 与 `isArchived` 均保持原样未变

#### Scenario: Explicit retroactive apply updates matching stored articles
- **GIVEN** 本地存储中有 2 篇未读且未归档、标题含 `[Hiring]` 的既有文章，且对应规则动作为 `archive`
- **WHEN** 用户保存规则后显式点击「应用到现有文章」
- **THEN** 这 2 篇匹配文章的 `isArchived` 立即更新为 `true` 并从常规时间线收起，非匹配文章不受影响
