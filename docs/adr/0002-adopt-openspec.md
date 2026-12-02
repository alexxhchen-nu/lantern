# ADR-0002：采用 OpenSpec / Adopt OpenSpec

- 状态 / Status: Accepted
- 日期 / Date: 2026-12-01
- 决策者 / Deciders: Alex Chen

## 背景 / Context

仓库里曾经放了一套自制的 `specs/` 模板和工作流。Alex 要求使用
OpenSpec 或同类既有工具，做 glue coding，不要再发明一套流程。

The repo previously had a homemade `specs/` template and workflow. Alex
asked to use OpenSpec or similar established tooling: glue coding, not a
reinvented process.

## 决策 / Decision

采用 [OpenSpec](https://github.com/Fission-AI/OpenSpec)
（npm：`@fission-ai/openspec`）作为规格驱动开发工具。变更走官方流程：
探索 → 提案 → 审阅批准 → 应用 → 归档。项目上下文写在
[`openspec/config.yaml`](../../openspec/config.yaml)。自制的 `specs/`
目录删除。[`docs/adr/`](README.md) 保留，因为
[MADR](https://adr.github.io/madr/) 是既有标准，与 OpenSpec 互补。

Adopt [OpenSpec](https://github.com/Fission-AI/OpenSpec)
(npm: `@fission-ai/openspec`) as the spec-driven development tool.
Changes follow the official loop: explore → propose → review and approve
→ apply → archive. Project context lives in
[`openspec/config.yaml`](../../openspec/config.yaml). The homemade
`specs/` directory is removed. [`docs/adr/`](README.md) stays, because
[MADR](https://adr.github.io/madr/) is an established standard and
complements OpenSpec.

## 后果 / Consequences

- 好处 / Positive: 使用既有、针对改造型（brownfield）仓库的变更/delta
  流程，技能可在 Claude Code、Cursor、Codex 中调用。
  Uses an established, change-and-delta workflow designed for brownfield
  repos; skills work in Claude Code, Cursor, and Codex.
- 代价 / Negative: 代理需要安装或使用 OpenSpec CLI；技能文件随仓库提交。
  Agents need the OpenSpec CLI; skill files are committed with the repo.
- 后续 / Follow-up: 在 Alex 批准第一项功能变更之前，不写功能代码，也不制定主题系统。
  No feature code, and no theme system, until Alex approves a first
  feature change.

## 考虑过的方案 / Alternatives considered

| 方案 / Option | 为何未选 / Why not |
| --- | --- |
| 继续用自制 `specs/` / Keep homemade specs | 重复发明已有工具。 / Reinvents the tool. |
| [Spec Kit](https://github.com/github/spec-kit) | 更重。 / Heavier. |

## 关联 / Links

- 规格 / Spec: 无（工具与流程约定） / None (tooling and process)
- 取代 / Supersedes: 无 / None
- 被取代 / Superseded by: 无 / None
- 文档 / Docs: [openspec.dev/docs](https://openspec.dev/docs)
