# AGENTS.md

给所有在本仓库工作的编码代理。先读完再动手。

These rules apply to every coding agent in this repository. Read them
before you start.

## 先读 / Read first

1. 本文件。
2. 本次工作相关的规格：[`specs/`](specs/README.md)。
3. 近期决策与记录：[`docs/adr/`](docs/adr/README.md)、[`WORKLOG.md`](WORKLOG.md)。

## 规则 / Rules

- **先有规格，再写代码。** 没有状态为 Approved 的规格，不得写功能代码。
  若还没有规格，先按 [`specs/_template/`](specs/_template/) 起草，然后停下来等待批准。
- **仅文档或流程变更** 可以不对应功能规格，但仍须开 PR，并在结束前追加工作日志。
- **在分支上工作。** 开 PR，以 `main` 为基线。禁止向 `main` 推送，禁止合并。
- **测试来自验收标准。** 实现前把验收标准写成可运行的检查（Given/When/Then，
  或 EARS：`WHEN … THE SYSTEM SHALL …`）。未验证的代码不得称为完成。
- **结束前必须追加 [`WORKLOG.md`](WORKLOG.md)。** 每结束一次工作或每个 PR，
  都要在文首追加一条：日期（America/Chicago）、作者、规格引用、改了什么、
  跑了哪些测试及结果、下一步、PR 链接。
- **更新规格状态。** 实现并验证后标为 Implemented；被替代的标为 Superseded，
  并指向新规格。
- **重要决策写成 ADR。** 按 [`docs/adr/`](docs/adr/README.md) 新增，
  不要只写在聊天里。
- **密钥不得入库。** 不要提交 `.env`、令牌、密钥或真实凭据。
  需要密钥时走环境变量或私密渠道。
- **文档用中英双语。** 中文在前，或中英并列小节。保持简短。
- **主题系统尚未决定。** 不要自行选定或编写主题规格，直到 Alex 拍板。
  把它留作未决问题。

## 工作流 / Workflow

想法 → [`specs/`](specs/) 中的规格（Draft → Approved）→ 计划（design + tasks）→
按验收标准写测试 → 实现 → 验证 → 工作日志 → PR。

## 仓库地图 / Repo map

| 路径 | 用途 / Purpose |
| --- | --- |
| [`specs/`](specs/README.md) | 功能规格；从 `_template/` 复制 / Feature specs |
| [`docs/adr/`](docs/adr/README.md) | 架构决策记录 / Architecture Decision Records |
| [`WORKLOG.md`](WORKLOG.md) | 倒序工作日志 / Work log, newest first |
| [`prototype/`](prototype/) | 可点击原型 / Clickable prototype |
| [`docs/screenshots/`](docs/screenshots/) | 原型截图 / Prototype screenshots |
| [`research/`](research/) | 调研笔记 / Research notes |
| [`design/`](design/) | 早期 CSS 草稿 / Early CSS drafts |
