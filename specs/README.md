# 规格 / Specs

本目录存放功能规格。流程借鉴
[GitHub Spec Kit](https://github.com/github/spec-kit)
与 Kiro 的 requirements / design / tasks 三分法，但保持轻量。

This directory holds feature specs. The flow follows GitHub Spec Kit and
Kiro's requirements / design / tasks split, kept light.

## 一条规格如何存放 / Layout

每个功能一个目录：

```text
specs/NNNN-short-name/
  spec.md     问题、目标、用户故事、验收标准（对应 Kiro requirements）
  design.md   架构、数据、接口、备选方案
  tasks.md    实现清单；每项对应验收标准与验证方法
```

从 [`_template/`](_template/) 复制后改名。`NNNN` 是四位序号（从 `0001` 起），
`short-name` 用小写短横线英文名。

Copy [`_template/`](_template/) and rename it. `NNNN` is a four-digit
sequence starting at `0001`; `short-name` is a lowercase kebab-case slug.

## 生命周期 / Lifecycle

| 状态 / Status | 含义 / Meaning |
| --- | --- |
| Draft | 起草中，不可作为实现依据 / In draft; not a basis for implementation |
| Approved | Alex 已批准，可以写测试和代码 / Approved by Alex; tests and code may start |
| Implemented | 已实现并按验收标准验证 / Implemented and verified against the criteria |
| Superseded | 被新规格取代；必须链到新规格 / Replaced; must link to the new spec |

在 `spec.md` 文首标明状态。只有 Alex 可以把 Draft 改为 Approved。

Set the status at the top of `spec.md`. Only Alex can move a spec from
Draft to Approved.

## 规则 / Rules

- **没有 Approved 规格，不得写功能代码。** 可以先起草规格，然后停下来等批准。
  **No feature code without an Approved spec.** You may draft a spec, then
  stop and wait for approval.
- **验收标准必须可测试。** 使用 Given/When/Then，或 EARS：
  `WHEN <条件> THE SYSTEM SHALL <行为>`。含糊的「体验更好」不能作为验收标准。
  **Acceptance criteria must be testable.** Use Given/When/Then, or
  EARS: `WHEN <condition> THE SYSTEM SHALL <behavior>`. Vague goals such
  as "feels better" are not acceptance criteria.
- 文档用中英双语：中文在前，或中英并列。保持简短。
  Docs are bilingual: Chinese first, or side-by-side. Keep them short.
- **主题系统尚未决定。** 在 Alex 拍板之前，不要为此编写规格或选型。
  **The theme system is undecided.** Do not pick or spec a theme system
  until Alex decides.

## 工作顺序 / Flow

1. 复制模板，状态设为 Draft。 / Copy the template; set status to Draft.
2. 写 `spec.md`（含可测试的验收标准）和未决问题。
   Write `spec.md` with testable acceptance criteria and open questions.
3. 停下来，请 Alex 批准。 / Stop and ask Alex to approve.
4. 获批后写 `design.md` 与 `tasks.md`，按验收标准写测试，再实现。
   After approval, write `design.md` and `tasks.md`, add tests from the
   acceptance criteria, then implement.
5. 验证通过后把状态改为 Implemented，并在 [`WORKLOG.md`](../WORKLOG.md) 记一笔。
   After verification, mark the spec Implemented and append a
   [`WORKLOG.md`](../WORKLOG.md) entry.

当前还没有产品规格，只有模板。

There are no product specs yet, only the template.
