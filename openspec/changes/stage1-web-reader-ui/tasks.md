# Tasks: Stage 1 Web Reader UI

## 1. 静态视觉资产与组件底座 / Visual Assets & Component Foundation

- [ ] 1.1 将已定案的两张原创浅色素宣灯笼画册图优化落盘到 `apps/web/public/brand/`（`lantern-solitary.webp` 与 `lantern-trio.webp`），并核对两文件均存在且体积精简。
- [ ] 1.2 通过官方 `npx shadcn@latest add` 在 `apps/web` 按需引入 `resizable`、`dialog`、`command`、`input`、`switch` 组件源码，并验证 `pnpm typecheck` 通过。
- [ ] 1.3 在 `apps/web/src/styles/tokens.css` 确立纯白 `#ffffff` 棉纸微肌理默认语义令牌（完整保留 `--lantern-*` 扩展契约供未来多主题接入）、三档正文体变量与 `oil-motion-effect` 手感变量（`snap` / `glide` 与单处 4-2-6 呼吸动画 + `prefers-reduced-motion` 降级），并验证 `vite build` 通过。

## 2. 状态与精选书单层 / App-State & Starter Packs

- [ ] 2.1 在 `packages/app-state` 扩展无 DOM 的阅读工作区状态（文章已读/星标切换、`j`/`k` 定位、订阅源筛选、隐藏未读角标偏好、第 1 层主题预设/字体/字阶状态、第 2 层 CSS 片段增删开关状态），并编写对应 Vitest 单元测试验证通过。
- [ ] 2.2 提供零术语双语精选书单（Starter Packs）与轻量 OPML / `rsshub://` 导入解析入口，并编写单元测试验证一键点亮书单与导入订阅均可正确产出 Feed 与 Article 列表。

## 3. 零术语欢迎画册与清空态 / Casual Sky Onboarding & Inbox-Zero

- [ ] 3.1 实现零订阅时的「天空中的孔明灯」双入口欢迎画册页（展示素宣纯净三灯组、`先点亮几盏你喜欢的灯` 精选书单一键入口与 OPML/链接导入入口），并编写对应 OpenSpec 场景 Vitest 测试验证 1–2 次点击直达阅读工作区。
- [ ] 3.2 实现清空态画册视图（展示素宣独灯、`天空清朗，歇一会儿` 平静文案与单处可降级呼吸动画），并编写 Vitest 场景测试验证标记最后一篇未读后自动切入清空态。

## 4. 居中三栏可拖拽阅读工作区与键盘流 / Centered 3-Pane Workspace & Shortcuts

- [ ] 4.1 实现无切屏顶条的全高居中三栏可拖拽工作区（左 `sidebar` + 中 `reader` 与底部悬浮磨砂胶囊 `toolbar` + 右无框排版 `timeline` 队列），确保无图文章横向铺满、四态可区分且正文限制 39rem 无眉标，编写对应 OpenSpec 场景 Vitest 测试验证通过。
- [ ] 4.2 接线 `j`/`k`/`s`/`m`/`o` 阅读快捷键与 `Cmd/Ctrl+K` 命令面板及侧栏「隐藏未读角标」开关，并编写 Vitest 场景测试覆盖所有快捷键与开关行为。

## 5. 排版偏好与第 2 层 CSS 片段浮层 / Typography & Layer 2 CSS Snippet Controls

- [ ] 5.1 实现轻量排版与零焦虑控制浮层（`data-lantern-region="controls"`：正文体切换、`--p-scale` 缩放与隐藏未读角标，暂不上多色主题切换器），并编写 Vitest 场景测试验证实时切换立即生效。
- [ ] 5.2 实现第 2 层 Obsidian 风格全界面 CSS 片段编辑器（新建、开关、实时预览、保存剥离 HTML 标签、`?safe_mode=1` 禁用兜底与安全模式提示条），并编写 Vitest 场景测试覆盖实时生效与安全模式绕过。

## 6. 全量校验与视觉验收 / Integration Verification & Visual Audit

- [ ] 6.1 运行 `pnpm typecheck`、`pnpm test`、`pnpm --filter @lantern/web build` 确认全部通过，并启动本地预览用截图工具实拍 1440×900 与 390×844 核验欢迎页、三栏工作区、主题浮层与清空态。
- [ ] 6.2 在 `WORKLOG.md` 文首追加实现与实测记录，准备 PR 给 Alex 审阅。

## Workflow follow-up

- 审批通过并合并实现 PR 后，通过 OpenSpec archive 流程将 `stage1-web-reader-ui` 合并入 `openspec/specs/`。
