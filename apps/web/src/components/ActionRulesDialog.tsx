import { useMemo, useState, type FormEvent } from "react";
import type { Feed, Group } from "@lantern/protocol";
import {
  validateRuleCondition,
  type ActionRule,
  type ActionRulePreview,
  type RuleActionType,
  type RuleCondition,
  type RuleField,
  type RuleMatchMode,
  type RuleOperator,
  type SaveActionRuleInput
} from "@lantern/app-state";
import { Plus, Sparkles, Trash2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";

const FIELD_LABELS: Record<RuleField, string> = {
  title: "标题",
  summary: "摘要",
  author: "作者",
  url: "链接"
};

const OPERATOR_LABELS: Record<RuleOperator, string> = {
  contains: "包含",
  not_contains: "不包含",
  starts_with: "开头为",
  regex: "正则"
};

const ACTION_LABELS: Record<RuleActionType, string> = {
  mark_read: "标为已读",
  star: "自动星标",
  archive: "自动归档"
};

function defaultCondition(): RuleCondition {
  return { field: "title", operator: "contains", value: "" };
}

export function ActionRulesDialog({
  open,
  onOpenChange,
  rules,
  feeds,
  groups,
  onSaveRule,
  onToggleRule,
  onDeleteRule,
  onPreviewRule,
  onApplyRetroactively
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  rules: readonly ActionRule[];
  feeds: readonly Feed[];
  groups: readonly Group[];
  onSaveRule: (input: SaveActionRuleInput) => ActionRule;
  onToggleRule: (ruleId: string) => void;
  onDeleteRule: (ruleId: string) => void;
  onPreviewRule: (draft: ActionRule) => ActionRulePreview;
  onApplyRetroactively: (ruleId: string) => number;
}) {
  const [name, setName] = useState("");
  const [scopeKind, setScopeKind] = useState<"all" | "group" | "feed">("all");
  const [targetGroupId, setTargetGroupId] = useState<string>("");
  const [targetFeedId, setTargetFeedId] = useState<string>("");
  const [matchMode, setMatchMode] = useState<RuleMatchMode>("all");
  const [conditions, setConditions] = useState<RuleCondition[]>([defaultCondition()]);
  const [actions, setActions] = useState<RuleActionType[]>(["archive"]);
  const [formError, setFormError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const feedTitleById = useMemo(
    () => new Map(feeds.map((f) => [f.id, f.title])),
    [feeds]
  );
  const groupNameById = useMemo(
    () => new Map(groups.map((g) => [g.id, g.name])),
    [groups]
  );

  const draftRule = useMemo<ActionRule>(
    () => ({
      id: "draft-preview",
      name: name.trim() || "规则预览",
      enabled: true,
      sortOrder: rules.length + 1,
      matchMode,
      conditions,
      actions,
      groupIds: scopeKind === "group" && targetGroupId ? [targetGroupId] : undefined,
      feedIds: scopeKind === "feed" && targetFeedId ? [targetFeedId] : undefined,
      createdAt: 0,
      updatedAt: 0
    }),
    [name, rules.length, matchMode, conditions, actions, scopeKind, targetGroupId, targetFeedId]
  );

  const firstConditionError = useMemo(() => {
    for (const cond of conditions) {
      if (!cond.value.trim()) continue;
      const check = validateRuleCondition(cond);
      if (!check.ok) return check.error;
    }
    return null;
  }, [conditions]);

  const hasNonEmptyCondition = conditions.some((c) => c.value.trim().length > 0);

  const livePreview = useMemo<ActionRulePreview | null>(() => {
    if (!open || !hasNonEmptyCondition || firstConditionError) return null;
    return onPreviewRule(draftRule);
  }, [open, hasNonEmptyCondition, firstConditionError, onPreviewRule, draftRule]);

  const toggleActionChoice = (action: RuleActionType) => {
    setActions((prev) =>
      prev.includes(action) ? prev.filter((a) => a !== action) : [...prev, action]
    );
  };

  const updateCondition = (index: number, patch: Partial<RuleCondition>) => {
    setConditions((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, ...patch } : item))
    );
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFeedback(null);

    if (conditions.length === 0) {
      setFormError("至少保留一条匹配条件。");
      return;
    }

    for (const cond of conditions) {
      const check = validateRuleCondition(cond);
      if (!check.ok) {
        setFormError(check.error);
        return;
      }
    }

    if (actions.length === 0) {
      setFormError("请至少选择一个命中后的动作。");
      return;
    }

    if (scopeKind === "group" && !targetGroupId) {
      setFormError("请选择目标分组。");
      return;
    }
    if (scopeKind === "feed" && !targetFeedId) {
      setFormError("请选择目标订阅源。");
      return;
    }

    const first = conditions[0]!;
    const derivedName =
      name.trim() ||
      `${FIELD_LABELS[first.field]}${OPERATOR_LABELS[first.operator]}「${first.value.trim()}」`;

    const saved = onSaveRule({
      name: derivedName,
      enabled: true,
      matchMode,
      conditions: conditions.map((c) => ({ ...c, value: c.value.trim() })),
      actions: [...actions],
      groupIds: scopeKind === "group" && targetGroupId ? [targetGroupId] : undefined,
      feedIds: scopeKind === "feed" && targetFeedId ? [targetFeedId] : undefined
    });

    setName("");
    setConditions([defaultCondition()]);
    setFeedback(`已保存规则「${saved.name}」`);
  };

  const describeScope = (rule: ActionRule) => {
    if (rule.feedIds?.length) {
      return `订阅源：${rule.feedIds.map((id) => feedTitleById.get(id) ?? id).join("、")}`;
    }
    if (rule.groupIds?.length) {
      return `分组：${rule.groupIds.map((id) => groupNameById.get(id) ?? id).join("、")}`;
    }
    return "全部订阅";
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88vh] overflow-y-auto bg-[var(--lantern-canvas)] sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle
            className="text-lg font-semibold text-[var(--lantern-ink-title)]"
            style={{ fontFamily: "var(--lantern-font-display)" }}
          >
            声明式降噪规则
          </DialogTitle>
          <DialogDescription className="text-[13px] text-[var(--lantern-ink-muted)]">
            100% 本地运行：刷新订阅时仅自动处理新入库文章，不覆盖你手动标过的已读与星标。
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          {/* Existing Rules */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between text-[12px] font-medium text-[var(--lantern-ink-muted)]">
              <span>已启用与已保存规则 ({rules.length})</span>
              {feedback ? (
                <span className="text-[var(--lantern-seal)]">{feedback}</span>
              ) : null}
            </div>

            {rules.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--lantern-hairline-strong)] bg-[var(--lantern-surface-soft)] px-4 py-3 text-[12.5px] text-[var(--lantern-ink-muted)]">
                暂无降噪规则。在下方创建一条规则后，可先实时预览命中篇数再保存或回溯应用。
              </div>
            ) : (
              <div className="space-y-2">
                {rules.map((rule) => (
                  <div
                    key={rule.id}
                    data-lantern-action-rule={rule.id}
                    className="rounded-xl border-[0.5px] border-[var(--lantern-hairline-strong)] bg-[var(--lantern-surface-soft)] px-3.5 py-2.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="truncate text-[13.5px] font-semibold text-[var(--lantern-ink-title)]">
                            {rule.name}
                          </span>
                          <span className="rounded-full border-[0.5px] border-[var(--lantern-hairline)] bg-[var(--lantern-canvas)] px-2 py-0.5 text-[11px] text-[var(--lantern-ink-muted)]">
                            {describeScope(rule)}
                          </span>
                          {rule.actions.map((act) => (
                            <span
                              key={act}
                              className="rounded-full bg-[var(--lantern-seal)]/12 px-2 py-0.5 text-[11px] font-medium text-[var(--lantern-seal)]"
                            >
                              {ACTION_LABELS[act]}
                            </span>
                          ))}
                        </div>
                        <p className="truncate text-[12px] text-[var(--lantern-ink-muted)]">
                          {rule.matchMode === "all" ? "满足全部：" : "满足任一："}
                          {rule.conditions
                            .map(
                              (c) =>
                                `${FIELD_LABELS[c.field]} ${OPERATOR_LABELS[c.operator]}「${c.value}」`
                            )
                            .join(" · ")}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <Switch
                          checked={rule.enabled}
                          onCheckedChange={() => onToggleRule(rule.id)}
                          aria-label={`启用规则 ${rule.name}`}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const updated = onApplyRetroactively(rule.id);
                            setFeedback(
                              updated > 0
                                ? `已回溯应用到 ${updated} 篇现有文章`
                                : "当前库中没有需要新增变更的匹配文章"
                            );
                          }}
                          className="lantern-press rounded-full border-[0.5px] border-[var(--lantern-hairline-strong)] bg-[var(--lantern-canvas)] px-2.5 py-1 text-[11.5px] font-medium text-[var(--lantern-ink-title)] hover:bg-[var(--lantern-surface-hover)]"
                        >
                          应用到现有文章
                        </button>
                        <button
                          type="button"
                          aria-label={`删除规则 ${rule.name}`}
                          onClick={() => {
                            onDeleteRule(rule.id);
                            setFeedback(`已删除规则「${rule.name}」`);
                          }}
                          className="lantern-press grid h-7 w-7 place-items-center rounded-md text-[var(--lantern-ink-muted)] hover:bg-[var(--lantern-surface-hover)] hover:text-[var(--lantern-seal)]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Create Rule Form */}
          <form
            onSubmit={handleSubmit}
            className="space-y-3.5 border-t-[0.5px] border-[var(--lantern-hairline)] pt-4"
          >
            <div className="text-[13px] font-semibold text-[var(--lantern-ink-title)]">
              新建降噪规则
            </div>

            <div className="grid gap-2.5 sm:grid-cols-3">
              <input
                type="text"
                aria-label="规则名称"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="规则名称（可选，默认自动生成）"
                className="sm:col-span-1 rounded-lg border-[0.5px] border-[var(--lantern-hairline-strong)] bg-[var(--lantern-surface-soft)] px-2.5 py-1.5 text-[12.5px] text-[var(--lantern-ink-title)] outline-none focus:border-[var(--lantern-ink-title)]"
              />
              <select
                aria-label="作用范围"
                value={scopeKind}
                onChange={(e) => setScopeKind(e.target.value as "all" | "group" | "feed")}
                className="rounded-lg border-[0.5px] border-[var(--lantern-hairline-strong)] bg-[var(--lantern-surface-soft)] px-2.5 py-1.5 text-[12.5px] text-[var(--lantern-ink-title)] outline-none"
              >
                <option value="all">作用于全部订阅</option>
                <option value="group">仅限定某个分组</option>
                <option value="feed">仅限定某个订阅源</option>
              </select>
              <select
                aria-label="匹配方式"
                value={matchMode}
                onChange={(e) => setMatchMode(e.target.value as RuleMatchMode)}
                className="rounded-lg border-[0.5px] border-[var(--lantern-hairline-strong)] bg-[var(--lantern-surface-soft)] px-2.5 py-1.5 text-[12.5px] text-[var(--lantern-ink-title)] outline-none"
              >
                <option value="all">满足全部条件</option>
                <option value="any">满足任意一条</option>
              </select>
            </div>

            {scopeKind === "group" ? (
              <select
                aria-label="选择目标分组"
                value={targetGroupId}
                onChange={(e) => setTargetGroupId(e.target.value)}
                className="w-full rounded-lg border-[0.5px] border-[var(--lantern-hairline-strong)] bg-[var(--lantern-surface-soft)] px-2.5 py-1.5 text-[12.5px] text-[var(--lantern-ink-title)] outline-none"
              >
                <option value="">请选择分组…</option>
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            ) : null}

            {scopeKind === "feed" ? (
              <select
                aria-label="选择目标订阅源"
                value={targetFeedId}
                onChange={(e) => setTargetFeedId(e.target.value)}
                className="w-full rounded-lg border-[0.5px] border-[var(--lantern-hairline-strong)] bg-[var(--lantern-surface-soft)] px-2.5 py-1.5 text-[12.5px] text-[var(--lantern-ink-title)] outline-none"
              >
                <option value="">请选择订阅源…</option>
                {feeds.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.title}
                  </option>
                ))}
              </select>
            ) : null}

            {/* Conditions */}
            <div className="space-y-2">
              {conditions.map((cond, idx) => (
                <div key={idx} className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label={`匹配字段 ${idx + 1}`}
                    value={cond.field}
                    onChange={(e) =>
                      updateCondition(idx, { field: e.target.value as RuleField })
                    }
                    className="rounded-lg border-[0.5px] border-[var(--lantern-hairline-strong)] bg-[var(--lantern-surface-soft)] px-2 py-1.5 text-[12px] text-[var(--lantern-ink-title)] outline-none"
                  >
                    <option value="title">标题</option>
                    <option value="summary">摘要</option>
                    <option value="author">作者</option>
                    <option value="url">链接</option>
                  </select>
                  <select
                    aria-label={`匹配操作符 ${idx + 1}`}
                    value={cond.operator}
                    onChange={(e) =>
                      updateCondition(idx, { operator: e.target.value as RuleOperator })
                    }
                    className="rounded-lg border-[0.5px] border-[var(--lantern-hairline-strong)] bg-[var(--lantern-surface-soft)] px-2 py-1.5 text-[12px] text-[var(--lantern-ink-title)] outline-none"
                  >
                    <option value="contains">包含</option>
                    <option value="not_contains">不包含</option>
                    <option value="starts_with">开头为</option>
                    <option value="regex">正则</option>
                  </select>
                  <input
                    type="text"
                    aria-label={`匹配内容 ${idx + 1}`}
                    value={cond.value}
                    onChange={(e) => updateCondition(idx, { value: e.target.value })}
                    placeholder={cond.operator === "regex" ? "^\\[AD\\]\\s+" : "例如 Sponsor 或 周报"}
                    className="min-w-0 flex-1 rounded-lg border-[0.5px] border-[var(--lantern-hairline-strong)] bg-[var(--lantern-surface-soft)] px-2.5 py-1.5 text-[12.5px] text-[var(--lantern-ink-title)] outline-none focus:border-[var(--lantern-ink-title)]"
                  />
                  {conditions.length > 1 ? (
                    <button
                      type="button"
                      aria-label={`移除条件 ${idx + 1}`}
                      onClick={() =>
                        setConditions((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="rounded-md px-2 py-1 text-[11.5px] text-[var(--lantern-ink-muted)] hover:bg-[var(--lantern-surface-hover)] hover:text-[var(--lantern-seal)]"
                    >
                      移除
                    </button>
                  ) : null}
                </div>
              ))}
              <button
                type="button"
                onClick={() => setConditions((prev) => [...prev, defaultCondition()])}
                className="lantern-press inline-flex items-center gap-1 text-[12px] font-medium text-[var(--lantern-ink-muted)] hover:text-[var(--lantern-ink-title)]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>添加一条条件</span>
              </button>
            </div>

            {/* Actions */}
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-[12px] font-medium text-[var(--lantern-ink-muted)]">
                命中动作：
              </span>
              {(["mark_read", "star", "archive"] as const).map((act) => {
                const checked = actions.includes(act);
                return (
                  <label
                    key={act}
                    className={`lantern-press inline-flex cursor-pointer items-center gap-1.5 rounded-full border-[0.5px] px-3 py-1 text-[12px] font-medium ${
                      checked
                        ? "border-[var(--lantern-seal)] bg-[var(--lantern-seal)]/10 text-[var(--lantern-seal)]"
                        : "border-[var(--lantern-hairline-strong)] bg-[var(--lantern-surface-soft)] text-[var(--lantern-ink-muted)]"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleActionChoice(act)}
                      className="sr-only"
                    />
                    <span>{ACTION_LABELS[act]}</span>
                  </label>
                );
              })}
            </div>

            {/* Live Dry-Run Preview */}
            {firstConditionError ? (
              <p role="alert" className="text-[12px] text-[var(--lantern-seal)]">
                {firstConditionError}
              </p>
            ) : livePreview ? (
              <div
                data-lantern-rule-preview="true"
                className="rounded-xl border-[0.5px] border-[var(--lantern-hairline-strong)] bg-[var(--lantern-surface-soft)] px-3.5 py-2.5 text-[12px]"
              >
                <div className="flex items-center gap-1.5 font-medium text-[var(--lantern-ink-title)]">
                  <Sparkles className="h-3.5 w-3.5 text-[var(--lantern-seal)]" />
                  <span>实时预览（未改写库内数据）：当前命中 {livePreview.matchCount} 篇文章</span>
                </div>
                {livePreview.sampleTitles.length > 0 ? (
                  <ul className="mt-1.5 space-y-0.5 text-[11.5px] text-[var(--lantern-ink-muted)]">
                    {livePreview.sampleTitles.slice(0, 3).map((title, idx) => (
                      <li key={idx} className="truncate">
                        · {title}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : null}

            {formError ? (
              <p role="alert" className="text-[12px] text-[var(--lantern-seal)]">
                {formError}
              </p>
            ) : null}

            <div className="flex justify-end gap-2 pt-1">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onOpenChange(false)}
              >
                关闭
              </Button>
              <Button type="submit" size="sm" className="rounded-full">
                保存规则
              </Button>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
