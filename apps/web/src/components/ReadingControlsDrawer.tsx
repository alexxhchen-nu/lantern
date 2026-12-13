import { useEffect, useState } from "react";
import {
  DEFAULT_APPEARANCE_PREFERENCES,
  type ColorSchemePreference,
  type ReaderBodyFont,
  type ResolvedColorScheme,
  type ThemePreset,
  type TimelineLayout
} from "@lantern/app-state";
import type { ThemeSnippet } from "@lantern/protocol";
import { THEME_PRESETS } from "@/lib/appearance";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { RefreshCw, RotateCcw, X, Plus, Trash2 } from "lucide-react";
import type { ProxyConfig } from "@/lib/proxy-fetcher";

const FONT_OPTIONS: Array<{ value: ReaderBodyFont; label: string; subtitle: string }> = [
  { value: "sans", label: "现代博物", subtitle: "Inter + 思源黑体" },
  { value: "serif", label: "宋韵画册", subtitle: "Newsreader + 思源宋体" },
  { value: "wenkai", label: "温润文楷", subtitle: "霞鹜文楷 / 楷体" }
];

const SCHEME_OPTIONS: Array<{ value: ColorSchemePreference; label: string }> = [
  { value: "light", label: "浅色" },
  { value: "dark", label: "深色" },
  { value: "system", label: "跟随系统" }
];

export function ReadingControlsDrawer({
  open,
  onClose,
  preset = DEFAULT_APPEARANCE_PREFERENCES.preset,
  onChangePreset,
  colorScheme = DEFAULT_APPEARANCE_PREFERENCES.colorScheme,
  resolvedTheme = "light",
  onChangeColorScheme,
  glassBlur = DEFAULT_APPEARANCE_PREFERENCES.glassBlur,
  onChangeGlassBlur,
  glassOpacity = DEFAULT_APPEARANCE_PREFERENCES.glassOpacity,
  onChangeGlassOpacity,
  readingMeasure = DEFAULT_APPEARANCE_PREFERENCES.readingMeasure,
  onChangeReadingMeasure,
  onResetAppearance,
  bodyFont,
  onChangeBodyFont,
  fontScale,
  onChangeFontScale,
  hideUnreadBadges,
  onChangeHideUnreadBadges,
  timelineLayout,
  onChangeTimelineLayout,
  showCovers,
  onChangeShowCovers,
  snippets,
  onAddSnippet,
  onToggleSnippet,
  onUpdateSnippetCss,
  onRemoveSnippet,
  proxyConfig,
  onSaveProxyConfig,
  onClearProxyConfig,
  onRefreshAll,
  isRefreshing = false,
  feedErrorCount = 0
}: {
  open: boolean;
  onClose: () => void;
  preset?: ThemePreset;
  onChangePreset?: (preset: ThemePreset) => void;
  colorScheme?: ColorSchemePreference;
  resolvedTheme?: ResolvedColorScheme;
  onChangeColorScheme?: (scheme: ColorSchemePreference) => void;
  glassBlur?: number;
  onChangeGlassBlur?: (blur: number) => void;
  glassOpacity?: number;
  onChangeGlassOpacity?: (opacity: number) => void;
  readingMeasure?: number;
  onChangeReadingMeasure?: (measure: number) => void;
  onResetAppearance?: () => void;
  bodyFont: ReaderBodyFont;
  onChangeBodyFont: (font: ReaderBodyFont) => void;
  fontScale: number;
  onChangeFontScale: (scale: number) => void;
  hideUnreadBadges: boolean;
  onChangeHideUnreadBadges: (hide: boolean) => void;
  timelineLayout: TimelineLayout;
  onChangeTimelineLayout: (layout: TimelineLayout) => void;
  showCovers: boolean;
  onChangeShowCovers: (show: boolean) => void;
  snippets: readonly ThemeSnippet[];
  onAddSnippet: (name: string, css: string) => void;
  onToggleSnippet: (id: string) => void;
  onUpdateSnippetCss: (id: string, css: string) => void;
  onRemoveSnippet: (id: string) => void;
  proxyConfig?: ProxyConfig;
  onSaveProxyConfig?: (next: ProxyConfig) => void;
  onClearProxyConfig?: () => void;
  onRefreshAll?: () => void;
  isRefreshing?: boolean;
  feedErrorCount?: number;
}) {
  const [newName, setNewName] = useState("");
  const [newCss, setNewCss] = useState(
    '[data-lantern-region="reader"] h1 {\n  letter-spacing: -0.015em;\n}'
  );
  const [draftProxyUrl, setDraftProxyUrl] = useState(proxyConfig?.proxyUrl ?? "");
  const [draftProxyToken, setDraftProxyToken] = useState(proxyConfig?.proxyToken ?? "");
  const [draftRsshub, setDraftRsshub] = useState(proxyConfig?.rsshubInstance ?? "");
  const [proxyNotice, setProxyNotice] = useState<string | null>(null);

  useEffect(() => {
    if (proxyConfig) {
      setDraftProxyUrl(proxyConfig.proxyUrl);
      setDraftProxyToken(proxyConfig.proxyToken);
      setDraftRsshub(proxyConfig.rsshubInstance);
    }
  }, [proxyConfig]);

  if (!open) return null;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCss.trim()) return;
    onAddSnippet(newName || "自定义片段", newCss);
    setNewName("");
  };

  return (
    <div className="fixed inset-0 z-40">
      <button
        type="button"
        aria-label="关闭排版与样式片段浮层"
        onClick={onClose}
        className="fixed inset-0 bg-black/10 backdrop-blur-[2px]"
      />

      <aside
        data-lantern-region="controls"
        aria-label="排版偏好与样式片段"
        className="lantern-stage-in lantern-glass-surface fixed top-1/2 left-1/2 z-50 flex max-h-[84vh] w-[min(740px,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 flex-col gap-5 overflow-y-auto rounded-2xl border-[0.5px] border-[var(--lantern-hairline-strong)] p-6 shadow-[var(--lantern-shadow-float)]"
      >
        <div className="flex items-center justify-between border-b-[0.5px] border-[var(--lantern-hairline)] pb-3.5">
          <div>
            <h2
              className="text-[17px] font-semibold text-[var(--lantern-ink-title)]"
              style={{ fontFamily: "var(--lantern-font-display)" }}
            >
              排版与样式片段
            </h2>
            <p className="mt-0.5 text-[11.5px] text-[var(--lantern-ink-muted)]">
              第 1 层实时外观控制 · 第 2 层全界面 CSS 片段
            </p>
          </div>
          <button
            type="button"
            aria-label="关闭"
            onClick={onClose}
            className="lantern-press grid h-7 w-7 place-items-center rounded-lg text-[var(--lantern-ink-muted)] hover:bg-[var(--lantern-surface-hover)] hover:text-[var(--lantern-ink-title)]"
          >
            <X className="lantern-icon-snap h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {/* Column 1 — Layer 1: Presets, Color Scheme, Liquid Glass, Typography */}
        <section className="space-y-3 md:border-r-[0.5px] md:border-[var(--lantern-hairline)] md:pr-6">
          {onChangePreset ? (
            <div className="space-y-1.5">
              <div className="text-[11.5px] font-medium text-[var(--lantern-ink-muted)]">
                博物与中国色预设
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {THEME_PRESETS.map((item, idx) => {
                  const swatch = item[resolvedTheme];
                  const active = preset === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-lantern-preset-option={item.id}
                      aria-pressed={active}
                      onClick={() => onChangePreset(item.id)}
                      className={`lantern-press flex items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-left ${
                        idx === 0 ? "col-span-2" : ""
                      } ${
                        active
                          ? "border-[var(--lantern-ink-title)] bg-[var(--lantern-canvas)] text-[var(--lantern-ink-title)]"
                          : "border-[var(--lantern-hairline)] bg-[var(--lantern-surface-soft)] text-[var(--lantern-ink-body)] hover:border-[var(--lantern-hairline-strong)]"
                      }`}
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-[12px] font-medium">
                          {item.label}
                        </span>
                        {idx === 0 ? (
                          <span className="block truncate text-[10.5px] text-[var(--lantern-ink-muted)]">
                            {item.subtitle}
                          </span>
                        ) : null}
                      </span>
                      <span aria-hidden="true" className="flex shrink-0 items-center gap-1">
                        <span
                          className="h-2.5 w-2.5 rounded-full border border-[var(--lantern-hairline-strong)]"
                          style={{ backgroundColor: swatch.canvas }}
                        />
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: swatch.accent }}
                        />
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: swatch.seal }}
                        />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          {onChangeColorScheme ? (
            <div className="space-y-1.5">
              <div className="text-[11.5px] font-medium text-[var(--lantern-ink-muted)]">
                明暗模式
              </div>
              <div className="grid grid-cols-3 gap-1.5 rounded-full border border-[var(--lantern-hairline)] bg-[var(--lantern-surface-soft)] p-1">
                {SCHEME_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={colorScheme === opt.value}
                    onClick={() => onChangeColorScheme(opt.value)}
                    className={`lantern-press rounded-full py-1.5 text-[12px] font-medium ${
                      colorScheme === opt.value
                        ? "bg-[var(--lantern-canvas)] text-[var(--lantern-ink-title)] shadow-xs"
                        : "text-[var(--lantern-ink-muted)] hover:text-[var(--lantern-ink-title)]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {onChangeGlassBlur || onChangeGlassOpacity ? (
            <div className="space-y-2.5 pt-0.5">
              {onChangeGlassBlur ? (
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[12px] text-[var(--lantern-ink-muted)]">
                    <span>玻璃模糊度</span>
                    <span className="tabular-nums font-medium text-[var(--lantern-ink-title)]">
                      {glassBlur}px
                    </span>
                  </div>
                  <input
                    aria-label="玻璃模糊度"
                    type="range"
                    min={0}
                    max={32}
                    step={2}
                    value={glassBlur}
                    onChange={(e) => onChangeGlassBlur(Number(e.target.value))}
                    className="w-full accent-[var(--lantern-accent)]"
                  />
                </div>
              ) : null}
              {onChangeGlassOpacity ? (
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[12px] text-[var(--lantern-ink-muted)]">
                    <span>玻璃通透度</span>
                    <span className="tabular-nums font-medium text-[var(--lantern-ink-title)]">
                      {Math.round(glassOpacity * 100)}%
                    </span>
                  </div>
                  <input
                    aria-label="玻璃通透度"
                    type="range"
                    min={0.55}
                    max={1}
                    step={0.05}
                    value={glassOpacity}
                    onChange={(e) => onChangeGlassOpacity(Number(e.target.value))}
                    className="w-full accent-[var(--lantern-accent)]"
                  />
                </div>
              ) : null}
            </div>
          ) : null}

          <div className="text-[11.5px] font-medium text-[var(--lantern-ink-muted)]">
            正文体切换
          </div>
          <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-[var(--lantern-hairline)] bg-[var(--lantern-surface-soft)] p-1">
            {FONT_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                aria-pressed={bodyFont === opt.value}
                onClick={() => onChangeBodyFont(opt.value)}
                className={`lantern-press rounded-xl px-1.5 py-1.5 text-center ${
                  bodyFont === opt.value
                    ? "bg-[var(--lantern-canvas)] text-[var(--lantern-ink-title)] shadow-xs"
                    : "text-[var(--lantern-ink-muted)] hover:text-[var(--lantern-ink-title)]"
                }`}
              >
                <span className="block text-[12px] font-medium">{opt.label}</span>
                <span className="mt-0.5 block truncate text-[10px] opacity-75">
                  {opt.subtitle}
                </span>
              </button>
            ))}
          </div>

          <div className="space-y-1.5 pt-1">
            <div className="flex items-center justify-between text-[12px] text-[var(--lantern-ink-muted)]">
              <span>字阶比例</span>
              <span className="tabular-nums font-medium text-[var(--lantern-ink-title)]">
                {fontScale.toFixed(2)}×
              </span>
            </div>
            <input
              aria-label="字阶比例"
              type="range"
              min={0.85}
              max={1.3}
              step={0.05}
              value={fontScale}
              onChange={(e) => onChangeFontScale(Number(e.target.value))}
              className="w-full accent-[var(--lantern-accent)]"
            />
          </div>

          {onChangeReadingMeasure ? (
            <div className="space-y-1.5 pt-0.5">
              <div className="flex items-center justify-between text-[12px] text-[var(--lantern-ink-muted)]">
                <span>正文行宽</span>
                <span className="tabular-nums font-medium text-[var(--lantern-ink-title)]">
                  {readingMeasure}rem
                </span>
              </div>
              <input
                aria-label="正文行宽"
                type="range"
                min={34}
                max={46}
                step={1}
                value={readingMeasure}
                onChange={(e) => onChangeReadingMeasure(Number(e.target.value))}
                className="w-full accent-[var(--lantern-accent)]"
              />
            </div>
          ) : null}

          {onResetAppearance ? (
            <div className="pt-1">
              <button
                type="button"
                onClick={onResetAppearance}
                className="lantern-press inline-flex w-full items-center justify-center gap-1.5 rounded-full border-[0.5px] border-[var(--lantern-hairline-strong)] bg-[var(--lantern-canvas)] py-1.5 text-[12px] font-medium text-[var(--lantern-ink-muted)] hover:bg-[var(--lantern-surface-hover)] hover:text-[var(--lantern-ink-title)]"
              >
                <RotateCcw className="lantern-icon-snap h-3 w-3" />
                恢复默认外观
              </button>
            </div>
          ) : null}
        </section>

        {/* Column 2 — Calm Toggles, Layer 2 Snippets & Proxy Settings */}
        <div className="space-y-5">
        <section className="space-y-2.5 border-b-[0.5px] border-[var(--lantern-hairline)] pb-4">
          <label className="flex cursor-pointer items-center justify-between rounded-xl border-[0.5px] border-[var(--lantern-hairline)] bg-[var(--lantern-canvas)] px-3 py-2.5 text-[13px] text-[var(--lantern-ink-title)]">
            <span>隐藏侧栏未读数字角标</span>
            <Switch
              aria-label="隐藏侧栏未读数字角标"
              checked={hideUnreadBadges}
              onCheckedChange={onChangeHideUnreadBadges}
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between rounded-xl border-[0.5px] border-[var(--lantern-hairline)] bg-[var(--lantern-canvas)] px-3 py-2.5 text-[13px] text-[var(--lantern-ink-title)]">
            <span>显示文章封面图</span>
            <Switch
              aria-label="显示文章封面图"
              checked={showCovers}
              onCheckedChange={onChangeShowCovers}
            />
          </label>

          <div className="space-y-1.5 pt-0.5">
            <div className="text-[11.5px] font-medium text-[var(--lantern-ink-muted)]">
              文章队列视图
            </div>
            <div className="grid grid-cols-2 gap-1.5 rounded-full border-[0.5px] border-[var(--lantern-hairline)] bg-[var(--lantern-surface-soft)] p-1">
              {(
                [
                  { value: "list", label: "极简列表" },
                  { value: "card", label: "画册卡片" }
                ] as const
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={timelineLayout === opt.value}
                  onClick={() => onChangeTimelineLayout(opt.value)}
                  className={`lantern-press rounded-full py-1.5 text-[12px] font-medium ${
                    timelineLayout === opt.value
                      ? "bg-[var(--lantern-canvas)] text-[var(--lantern-ink-title)] shadow-xs"
                      : "text-[var(--lantern-ink-muted)] hover:text-[var(--lantern-ink-title)]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Layer 2: Obsidian-style Full-UI CSS Snippets */}
        <section className="space-y-3">
          <div>
            <div className="text-[12px] font-medium text-[var(--lantern-ink-title)]">
              第 2 层 · Obsidian 风格全界面 CSS 片段
            </div>
            <p className="mt-0.5 text-[11.5px] text-[var(--lantern-ink-muted)]">
              实时预览生效；保存自动剥离 HTML 标签；访问 ?safe_mode=1 可一键禁用全部片段。
            </p>
          </div>

          <form onSubmit={handleAdd} className="space-y-2">
            <Input
              aria-label="片段名称"
              placeholder="片段名称（例如：加宽正文）"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="h-8 bg-[var(--lantern-canvas)] text-xs"
            />
            <textarea
              aria-label="自定义 CSS 内容"
              rows={4}
              value={newCss}
              onChange={(e) => setNewCss(e.target.value)}
              className="w-full rounded-xl border border-[var(--lantern-hairline-strong)] bg-[var(--lantern-canvas)] p-2.5 font-mono text-[11.5px] leading-relaxed text-[var(--lantern-ink-body)] outline-none focus:border-[var(--lantern-ink-title)]"
            />
            <Button type="submit" size="sm" className="w-full rounded-full text-xs">
              <Plus className="mr-1 h-3.5 w-3.5" />
              保存并实时启用片段
            </Button>
          </form>

          {snippets.length > 0 ? (
            <div className="space-y-2 pt-1">
              {snippets.map((snippet) => (
                <div
                  key={snippet.id}
                  className="rounded-xl border border-[var(--lantern-hairline)] bg-[var(--lantern-canvas)] p-2.5"
                >
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-medium text-[var(--lantern-ink-title)]">
                      {snippet.name}
                    </span>
                    <div className="flex items-center gap-2">
                      <Switch
                        aria-label={`切换片段 ${snippet.name}`}
                        checked={snippet.enabled}
                        onCheckedChange={() => onToggleSnippet(snippet.id)}
                      />
                      <button
                        type="button"
                        aria-label={`删除片段 ${snippet.name}`}
                        onClick={() => onRemoveSnippet(snippet.id)}
                        className="text-[var(--lantern-ink-muted)] hover:text-[var(--lantern-seal)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <textarea
                    aria-label={`编辑片段 ${snippet.name}`}
                    rows={2}
                    value={snippet.css}
                    onChange={(e) => onUpdateSnippetCss(snippet.id, e.target.value)}
                    className="w-full rounded-lg bg-[var(--lantern-surface-soft)] p-2 font-mono text-[11px] text-[var(--lantern-ink-body)] outline-none"
                  />
                </div>
              ))}
            </div>
          ) : null}
        </section>

        {proxyConfig && onSaveProxyConfig ? (
          <section className="space-y-2.5 border-t border-[var(--lantern-hairline)] pt-5">
            <div className="flex items-center justify-between">
              <div className="text-[12px] font-medium text-[var(--lantern-ink-title)]">
                同步与代理设置
              </div>
              {onRefreshAll ? (
                <button
                  type="button"
                  disabled={isRefreshing}
                  onClick={onRefreshAll}
                  className="lantern-press inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11.5px] font-medium text-[var(--lantern-ink-muted)] transition-colors hover:bg-[var(--lantern-surface-hover)] hover:text-[var(--lantern-ink-title)] disabled:opacity-50"
                >
                  <RefreshCw className={`h-3 w-3 ${isRefreshing ? "animate-spin" : ""}`} />
                  {isRefreshing ? "刷新中" : "立即刷新"}
                </button>
              ) : null}
            </div>
            {feedErrorCount > 0 ? (
              <p className="text-[11.5px] text-[var(--lantern-seal)]">
                最近一次同步有 {feedErrorCount} 个订阅源抓取受阻，可在侧栏对应源旁查看。
              </p>
            ) : null}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onSaveProxyConfig({
                  proxyUrl: draftProxyUrl,
                  proxyToken: draftProxyToken,
                  rsshubInstance: draftRsshub
                });
                setProxyNotice("已保存至本机浏览器存储。");
              }}
              className="space-y-2"
            >
              <Input
                aria-label="代理服务地址"
                placeholder="https://your-proxy.workers.dev"
                value={draftProxyUrl}
                onChange={(e) => setDraftProxyUrl(e.target.value)}
                className="h-8 bg-[var(--lantern-canvas)] font-mono text-xs"
              />
              <Input
                aria-label="代理访问令牌"
                type="password"
                placeholder="Bearer Token（仅存本机）"
                value={draftProxyToken}
                onChange={(e) => setDraftProxyToken(e.target.value)}
                className="h-8 bg-[var(--lantern-canvas)] font-mono text-xs"
              />
              <Input
                aria-label="RSSHub 实例地址"
                placeholder="https://rsshub.botgrove.me"
                value={draftRsshub}
                onChange={(e) => setDraftRsshub(e.target.value)}
                className="h-8 bg-[var(--lantern-canvas)] font-mono text-xs"
              />
              <div className="flex items-center gap-2 pt-0.5">
                <Button type="submit" size="sm" className="flex-1 rounded-full text-xs">
                  保存代理配置
                </Button>
                {onClearProxyConfig ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      onClearProxyConfig();
                      setProxyNotice("已清除本机配置。");
                    }}
                    className="rounded-full text-xs"
                  >
                    清除
                  </Button>
                ) : null}
              </div>
              {proxyNotice ? (
                <p className="text-[11px] text-[var(--lantern-ink-muted)]">{proxyNotice}</p>
              ) : null}
            </form>
          </section>
        ) : null}
        </div>
        </div>
      </aside>
    </div>
  );
}
