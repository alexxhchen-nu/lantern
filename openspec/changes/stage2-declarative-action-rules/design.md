# Design: Stage 2A Declarative Action Rules (`stage2-declarative-action-rules`)

## 1. 架构分层与数据流 / Architecture & Data Flow

保持 Lantern 既有的严格分层契约（`protocol` -> `feed-engine` / `storage-dexie` -> `app-state` -> `web`），无后端强制依赖：

```text
FeedFetcher -> parseFeedXml -> @lantern/feed-engine (evaluateRulesOnArticles)
                                     │
                                     ▼ (仅新入库文章 / 显式回溯)
                             @lantern/storage-dexie (v3: actionRules + articles)
                                     │
                                     ▼
                             @lantern/app-state (CRUD / dry-run preview / applyRuleToExisting)
```

## 2. 核心协议模型 / Core Protocol Types (`@lantern/protocol`)

- `RuleField`: `"title" | "summary" | "author" | "url"`
- `RuleOperator`: `"contains" | "not_contains" | "starts_with" | "regex"`
- `RuleMatchMode`: `"all" | "any"`
- `RuleActionType`: `"mark_read" | "star" | "archive"`
- `RuleCondition`: `{ field: RuleField; operator: RuleOperator; value: string; caseSensitive?: boolean }`
- `ActionRule`:
  - `id: string`
  - `name: string`
  - `enabled: boolean`
  - `sortOrder: number`
  - `matchMode: RuleMatchMode`
  - `conditions: RuleCondition[]`
  - `actions: RuleActionType[]`
  - `feedIds?: string[]`（空或未设表示匹配全部订阅）
  - `groupIds?: string[]`（空或未设表示匹配全部分组）
  - `createdAt: number`
  - `updatedAt: number`

`StorageAdapter` 增加：`listActionRules()`、`upsertActionRule(rule)`、`deleteActionRule(ruleId)`。

## 3. 安全求值与状态合并契约 / Safe Evaluation & State Semantics (`@lantern/feed-engine`)

1. **安全正则门禁 (`validateRegexPattern` / `compileSafeRegex`)**：
   - 最大长度限制 `200` 字符。
   - 使用 `try { new RegExp(...) } catch` 捕获语法错误；校验阶段返回明确中文错误提示，求值阶段安全视为不匹配（不抛出异常）。
   - 条件 `value.trim() === ""` 视为无效条件（不匹配整库）。
2. **仅对新文章自动求值，绝不覆盖既有人工状态**：
   - `upsertArticles` 本身已对已存在的 `prev` 文章保留 `prev.isRead` / `prev.isStarred` / `prev.isArchived`。
   - 在 `refreshFeed` 中，解析出 `parsedArticles` 后，先过滤出本地 `state.articles` 中尚不存在的 `id` 列表，或统一经纯函数计算建议初始状态，再由 `storage-dexie` 对已有 `id` 保持原状态不变。这样即使多条规则组合也不会反复覆盖用户手动取消星标或标记未读的历史决定。
3. **动作组合语义**：
   - 单篇文章可按 `sortOrder` 命中多条规则；动作取累加并集：
     - `mark_read` -> `isRead: true`
     - `star` -> `isStarred: true`
     - `archive` -> `isArchived: true`
   - 若规则的 `archive` 与 `star` 同时命中，遵守既有「已星标归档留在星标视图」规格。
4. **Dry-Run 预览与显式回溯**：
   - `previewActionRule(rule, articles, feeds)`: 返回 `{ matchCount: number; matchedArticleIds: string[]; sampleTitles: string[] }`，纯只读，零副作用。
   - `applyActionRuleRetroactively(ruleId)`: 在工作区显式对当前内存与存储中的匹配文章批量写入 `markArticleRead` / `toggleArticleStar` / `toggleArticleArchive`（或一次性 `bulkPut` 更新，保持写穿与乐观 UI 同步）。

## 4. Dexie v3 升级路径 (`@lantern/storage-dexie`)

- 在 `LanternDexieDatabase` 保留 `.version(1)`、`.version(2)` 完整定义，新增 `.version(3).stores({ ..., actionRules: "id, enabled, sortOrder" })`；不修改现有表字段，零数据迁移风险。

## 5. UI 落点与极简交互 (`@lantern/web`)

- **入口**：左侧栏底部工具区新增极简 `SlidersHorizontal` / `Filter`「降噪规则」图标按钮；`CommandPalette`（`⌘K`）同步增加「打开降噪规则」。
- **交互弹窗 (`ActionRulesDialog.tsx`)**：
  - 使用现有 shadcn `Dialog`，延续纯白画布 + `0.5px` 极细分割线 + 朱砂正红 `#c83226` 激活状态，零 `transition-all`。
  - 列表区展示已有规则（名称、作用范围、命中动作、启停开关、`应用到现有文章`、删除）。
  - 新建/编辑表单支持：规则名称、范围（全部订阅 / 指定订阅源 / 指定分组）、匹配模式（全部满足 / 任一满足）、1 至多条条件行（字段 + 操作符 + 关键词/正则，正则非法时即时红字提示）、动作多选（`标为已读` / `星标` / `归档`），底部实时展示「当前库中命中 N 篇」预览与代表标题，防止误伤订阅。
