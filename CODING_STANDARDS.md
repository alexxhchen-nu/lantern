# 代码规范 / Coding Standards

本文件记录 Lantern 仓库在编写与审查代码时须共同遵守的缺陷防线。仅收入历史缺陷、全仓清理或既有契约中暴露出的规则，且不被类型检查或自动化脚本重复覆盖。

This document records the defect-prevention rules authors follow and reviewers check in the Lantern repository.

## 安全与隐私 / Security & Secrets

- **密钥与私有 URL 不得入库**：禁止将真实密钥、访问令牌、凭据、`.env` 文件或带有真实访问密钥查询参数的私有上游 URL 写入源码、测试固件或示例配置中（来源：`AGENTS.md`、PR #1）。
  Never commit real keys, tokens, credentials, `.env` files, or private upstream URLs containing live access-key query parameters in source, test fixtures, or sample configs (`AGENTS.md`, PR #1).

## Tailwind v4 与组件表面 / Styling & Design Tokens

- **Tailwind v4 语义色显式映射**：在使用 Tailwind v4 搭配 `shadcn/ui` 组件时，组件依赖的语义色变量必须在 `@theme inline` 中显式映射，防止弹窗、命令面板或表单控件退化为透明表面（来源：PR #12）。
  When using Tailwind v4 with `shadcn/ui`, explicitly map the semantic color tokens consumed by components inside `@theme inline` so dialogs, command palettes, and form surfaces never render transparent (PR #12).
- **主题令牌与自定义样式安全边界**：保留 `--lantern-*` 三层主题令牌与 `data-lantern-region` 稳定区块契约；用户自定义 CSS 片段在保存与注入前必须剥离 HTML 标签，并保留安全模式兜底（来源：`AGENTS.md`、`DESIGN.md`、PR #5、PR #10）。
  Preserve the `--lantern-*` semantic token layer and `data-lantern-region` hooks; custom CSS snippets must strip HTML tags before storage or injection and keep a safe-mode fallback (`AGENTS.md`, `DESIGN.md`, PR #5, PR #10).

## 动效与交互卫生 / Motion & Accessibility

- **交互控件禁止使用 `transition-all`**：按钮、开关、卡片与列表行等交互控件须显式声明过渡属性（如颜色、背景、边框、透明度或位移缩放），避免意外的布局重排与动画串扰（来源：PR #15）。
  Avoid `transition-all` on interactive controls (buttons, switches, cards, list rows); declare explicit transition properties such as color, background, border, opacity, or transform to prevent unintended layout transitions (PR #15).
- **动效渐进增强与降级**：页面切场与弹簧动效必须在不支持 View Transitions 的环境中安全同步降级，并完整响应用户的 `prefers-reduced-motion` 偏好（来源：PR #13、PR #15、`DESIGN.md`）。
  Page transitions and spring motion must progressively enhance—falling back cleanly when View Transitions are unsupported—and honor `prefers-reduced-motion` across all animated states (PR #13, PR #15, `DESIGN.md`).

## 维护本文件 / Maintaining this file

- 仅当某类缺陷曾出现在已修复的代码审查意见、修复提交、全仓清理或经验文档中，且尚未被 linter、typecheck 或 CI 自动拦截时，才写入本文件。规则表述应保持条件清晰，不依赖易变的具体符号名或魔法数字；当某条规则已被自动化检查接管，或所守护的代码已移除时，应及时将其清理。
- Add a rule here only when a defect class appeared in a fixed review finding, fix commit, codebase-wide cleanup, or documented learning and no automated check catches it. State the condition clearly without relying on volatile symbols or numbers, and prune rules once automated checks enforce them or the guarded code is removed.
