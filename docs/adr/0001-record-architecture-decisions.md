# ADR-0001：用 ADR 记录架构决策 / Record architecture decisions as ADRs

- 状态 / Status: Accepted
- 日期 / Date: 2026-12-01
- 决策者 / Deciders: Alex Chen

## 背景 / Context

Lantern 会由多名代理和人轮流改动。架构选择如果只留在聊天里，下次会话很难找回，也容易被默默改掉。

Lantern will be changed by multiple agents and people over time. If
architecture choices live only in chat, the next session cannot find
them, and they are easy to change quietly.

## 决策 / Decision

重要架构决策写入 [`docs/adr/`](README.md)，采用轻量 MADR 格式（背景、决策、
后果、考虑过的方案）。新 ADR 从 [`0000-template.md`](0000-template.md) 复制。
默认状态为 Proposed，经 Alex 同意后改为 Accepted。

Record significant architecture decisions in [`docs/adr/`](README.md)
using a light MADR format (context, decision, consequences, alternatives
considered). New ADRs start from [`0000-template.md`](0000-template.md).
The default status is Proposed; mark Accepted after Alex agrees.

本条自身为 Accepted：仓库从现在起采用 ADR。

This ADR itself is Accepted: the repository adopts ADRs from now on.

## 后果 / Consequences

- 好处 / Positive: 决策可检索、可追溯；代理在动手前可以先读这里。
  Decisions are searchable and auditable; agents can read them before
  starting work.
- 代价 / Negative: 多写一份短文档。小的、局部的实现选择不必写成 ADR。
  A short extra document. Small, local implementation choices do not need
  an ADR.
- 后续 / Follow-up: 新的架构选择按此流程记录。
  Record new architecture choices with this process.

## 考虑过的方案 / Alternatives considered

| 方案 / Option | 为何未选 / Why not |
| --- | --- |
| 只写在聊天或 PR 描述里 / Chat or PR only | 容易散落。 / Easy to lose. |
| 完整 Nygard 模板 / Full Nygard template | 现阶段过重。 / Heavier than needed now. |

## 关联 / Links

- 规格 / Spec: 无（流程约定，不是功能规格） / None (process, not a feature spec)
- 取代 / Supersedes: 无 / None
- 被取代 / Superseded by: 无 / None
