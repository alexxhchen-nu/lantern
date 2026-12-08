# AGENTS.md

给所有在本仓库工作的编码代理。先读完再动手。

These rules apply to every coding agent in this repository. Read them
before you start.

OpenSpec 2.x 不改写本文件（官方说明：目标是 [`.agents/`](.agents/skills/)
目录，不是 `AGENTS.md`）。下面的规则由本仓库维护，写在任何托管块之外。
若未来 `openspec init` 或 `openspec update` 插入托管块，须原样保留该块，
把本仓库规则放在块外。

OpenSpec 2.x does not write this file (official docs: the target is the
[`.agents/`](.agents/skills/) folder, not `AGENTS.md`). The rules below
are maintained here, outside any managed block. If a later `openspec init`
or `openspec update` inserts a managed block, leave that block intact and
keep these rules outside it.

## 先读 / Read first

1. 本文件。
2. OpenSpec：[快速入门](https://openspec.dev/docs/quickstart) 与本仓库的
   [`openspec/`](openspec/)。
3. 近期决策与记录：[`docs/adr/`](docs/adr/README.md)、[`WORKLOG.md`](WORKLOG.md)。

## 工作流 / Workflow

本仓库使用 [OpenSpec](https://github.com/Fission-AI/OpenSpec)
（`@fission-ai/openspec`）做规格驱动开发，不要再手写一套规格流程。

1. **探索 / Explore** — 先把问题想清楚，不写代码。
2. **提案 / Propose** — 生成 `openspec/changes/<id>/`（proposal、delta
   specs、design、tasks）。提案阶段只写计划，不要实现。
3. **审阅批准 / Review and approve** — Alex 审阅计划后再写功能代码。
4. **应用 / Apply** — 按 `tasks.md` 实现，并用规格场景做验证。
5. **归档 / Archive** — 把 delta 合并进 [`openspec/specs/`](openspec/specs/)，
   变更文件夹移到 `openspec/changes/archive/`。
6. 在 [`WORKLOG.md`](WORKLOG.md) 记一笔，然后开 PR。

在 Claude Code 或 Cursor 中用 `/openspec`、`/openspec-explore`、
`/openspec-propose`、`/openspec-apply-change`、`/openspec-archive-change`。
在 Codex 中用 `$openspec`、`$openspec-propose` 等（Codex 不识别以 `/`
开头的技能名）。技能文件在 [`.agents/skills/`](.agents/skills/)；
Claude Code 还有 [`.claude/skills/`](.claude/skills/) 下的链接。

## 规则 / Rules

- **先有已批准的 OpenSpec 变更，再写功能代码。** 没有经过审阅的
  `openspec/changes/<id>/` 不得实现。可以先跑 propose，然后停下来等批准。
- **仅文档或流程变更** 可以不对应 OpenSpec 变更，但仍须开 PR，并在结束前追加工作日志。
- **在分支上工作。** 开 PR，以 `main` 为基线。禁止向 `main` 推送，禁止合并。
- **测试来自 OpenSpec 场景。** 实现前把 delta 规格里的场景写成可运行的检查
  （`WHEN` / `THEN`，需要时加上 `GIVEN` / `AND`）。未验证的代码不得称为完成。
- **结束前必须追加 [`WORKLOG.md`](WORKLOG.md)。** 每结束一次工作或每个 PR，
  都要在文首追加一条：日期（America/Chicago）、作者、OpenSpec 变更 id、
  改了什么、跑了哪些测试及结果、下一步、PR 链接。
- **归档后更新主规格。** 用 OpenSpec 的 archive 流程，让
  [`openspec/specs/`](openspec/specs/) 成为系统当前行为的真实来源。
- **重要决策写成 ADR。** 按 [`docs/adr/`](docs/adr/README.md) 新增，
  不要只写在聊天里。
- **密钥不得入库。** 不要提交 `.env`、令牌、密钥或真实凭据。
  需要密钥时走环境变量或私密渠道。
- **文档用中英双语。** 中文在前，或中英并列小节。保持简短。
- **主题与设计系统已定案。** 遵循 [`docs/adr/0004-theme-and-design-system.md`](docs/adr/0004-theme-and-design-system.md) 与 [`DESIGN.md`](DESIGN.md)（三层主题架构、Obsidian 全界面开放、浅色新国风 × 中国色 MCP × 液态玻璃 × DailyArt 画册感）；中英混排字体系统待专题轮次定案。
- **代码规范指针。** 写代码或审代码前先读 [`CODING_STANDARDS.md`](CODING_STANDARDS.md)，当某次改动确立或淘汰一项代码规范时同步更新。 / Read [`CODING_STANDARDS.md`](CODING_STANDARDS.md) before writing or reviewing code, and update it when a change establishes or retires a rule.
- **审查策略指针。** 做代码审查前先读 [`REVIEW.md`](REVIEW.md)，当团队审查策略发生变化时同步更新。 / Read [`REVIEW.md`](REVIEW.md) before reviewing code, and update it when review policy changes.
- After a solved, verified problem, offer once to invoke the `ce-compound` skill at the completion checkpoint when the work corrected a wrong belief about how something behaves: an approach that failed, a review finding that exposed a real defect, or an assumption, document, or first diagnosis that turned out wrong. A naming, style, or preference change does not count. Work that went as first planned does not need the offer. Do not judge whether the lesson deserves a document: `ce-compound` decides whether it qualifies and what holds it (a test, a lint rule, a coding standard, or a learning), and writes nothing when nothing qualifies. Offer at the checkpoint so what it writes can ship in the PR that produced it, and only where the repository treats captured learnings as tracked, committed knowledge.
- Write every report, summary, or handoff to the user through the `ce-noslop` skill. This applies when you are the top-level agent writing to the user, not when you are a subagent reporting to its caller. Do not apply it to code, config, verbatim quotes, or text the user asked to post as written.

## 仓库地图 / Repo map

| 路径 | 用途 / Purpose |
| --- | --- |
| [`openspec/`](openspec/) | OpenSpec 配置、主规格与变更 / Config, specs, and changes |
| [`.agents/skills/`](.agents/skills/) | OpenSpec 技能 / Official skills |
| [`docs/adr/`](docs/adr/README.md) | 架构决策（MADR） / ADRs |
| [`WORKLOG.md`](WORKLOG.md) | 倒序工作日志 / Work log, newest first |
| [`prototype/`](prototype/) | 可点击原型 / Clickable prototype |
| [`docs/screenshots/`](docs/screenshots/) | 原型截图 / Prototype screenshots |
| [`research/`](research/) | 调研笔记 / Research notes |
| [`design/`](design/) | 早期 CSS 草稿 / Early CSS drafts |
| [`docs/solutions/`](docs/solutions/) | 过往踩坑、最佳实践与工作流方案知识库（按分类组织，含 `module`、`tags`、`problem_type` YAML 前置元数据），在相关模块开发或排障时参考 / Documented solutions to past problems (bugs, best practices, workflow patterns), organized by category with YAML frontmatter (`module`, `tags`, `problem_type`), relevant when implementing or debugging in a documented area |
| [`CODING_STANDARDS.md`](CODING_STANDARDS.md) | 代码规范（编写或审查代码前阅读，规则变更时更新） / Coding standards (read before writing or reviewing code) |
| [`REVIEW.md`](REVIEW.md) | 代码审查策略与规范入口（审查代码前阅读） / Code review policy and standards entry point (read before reviewing code) |
