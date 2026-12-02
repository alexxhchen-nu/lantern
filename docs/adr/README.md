# 架构决策记录 / Architecture Decision Records

本目录用轻量
[MADR](https://adr.github.io/madr/)
记录已经做出的架构决策，便于之后的代理和人查阅，而不必翻聊天记录。
MADR 是既有标准，与 OpenSpec 并行使用，不互相替代。官方模板：
[官方模板](
https://github.com/adr/madr/blob/main/template/adr-template.md)。

This directory records architecture decisions in a light
[MADR](https://adr.github.io/madr/)
format, so later agents and people can read them without digging through
chat. MADR is an established standard; it sits beside OpenSpec and does
not replace it. Official template:
[adr-template.md](
https://github.com/adr/madr/blob/main/template/adr-template.md).

## 如何新增 / How to add one

1. 复制 [`0000-template.md`](0000-template.md) 为 `NNNN-short-name.md`
   （四位序号，与规格编号相互独立）。
2. 填写背景、决策、后果和考虑过的方案。
3. 状态先用 Proposed；Alex 同意后改为 Accepted。
4. 在 [`WORKLOG.md`](../../WORKLOG.md) 提到这条 ADR，必要时在相关 OpenSpec 变更里链接它。

Copy [`0000-template.md`](0000-template.md) to `NNNN-short-name.md`
(four-digit sequence, independent of spec numbers). Fill in context,
decision, consequences, and alternatives. Start as Proposed; mark
Accepted after Alex agrees. Mention the ADR in
[`WORKLOG.md`](../../WORKLOG.md) and link it from the relevant
OpenSpec change when needed.

## 状态 / Status

Proposed、Accepted、Deprecated、Superseded（须指向新 ADR）。

Proposed, Accepted, Deprecated, or Superseded (must point to the new ADR).

## 索引 / Index

| 编号 / ID | 标题 / Title | 状态 / Status |
| --- | --- | --- |
| [0001](0001-record-architecture-decisions.md) | 采用 ADR / Adopt ADRs | Accepted |
| [0002](0002-adopt-openspec.md) | 采用 OpenSpec / Adopt OpenSpec | Accepted |
| [0003](0003-stage1-tech-stack.md) | 阶段 1 技术栈与全平台骨架 / Stage 1 tech stack and multi-platform foundation | Accepted |
| [0004](0004-theme-and-design-system.md) | 三层主题系统与现代新国风液态玻璃设计语言 / Three-layer theme system and Neo-Chinese Liquid Glass design language | Accepted |
