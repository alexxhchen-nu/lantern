# 规格：{短标题} / Spec: {short title}

| 字段 / Field | 值 / Value |
| --- | --- |
| 状态 / Status | Draft |
| 序号 / ID | NNNN-short-name |
| 负责人 / Owner | |
| 日期 / Date | YYYY-MM-DD |

状态只能是：Draft、Approved、Implemented、Superseded。

Status must be one of: Draft, Approved, Implemented, Superseded.

## 问题 / Problem

{要解决什么？为谁？现在哪里不够？}

{What problem, for whom, and what is insufficient today?}

## 目标 / Goals

- {可观察的结果 1}
- {可观察的结果 2}

## 非目标 / Non-goals

- {这次明确不做的事}
- 不要在此选定或设计主题系统（尚未决定）。
  Do not pick or design a theme system here (undecided).

## 用户故事 / User stories

1. 作为 {角色}，我想 {行动}，以便 {价值}。
   As a {role}, I want to {action}, so that {value}.

## 验收标准 / Acceptance criteria

每条都必须可测试。用 Given/When/Then，或 EARS
（`WHEN {条件} THE SYSTEM SHALL {行为}`）。

Each criterion must be testable. Use Given/When/Then, or EARS
(`WHEN {condition} THE SYSTEM SHALL {behavior}`).

- **AC-1**
  - Given {前置}
  - When {行动}
  - Then {可观察结果}
- **AC-2**
  - WHEN {条件} THE SYSTEM SHALL {行为}

## 未决问题 / Open questions

- {必须由 Alex 决定的问题}

## 备注 / Notes

- 相关 ADR：
- 取代 / Supersedes：
- 被取代 / Superseded by：
