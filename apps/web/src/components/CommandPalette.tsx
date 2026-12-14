import type { Article, Feed } from "@lantern/protocol";
import type { ColorSchemePreference, SmartView, ThemePreset } from "@lantern/app-state";
import { THEME_PRESETS } from "@/lib/appearance";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator
} from "@/components/ui/command";

export function CommandPalette({
  open,
  onOpenChange,
  feeds,
  articles = [],
  onSelectView,
  onSelectFeed,
  onSelectArticle,
  onOpenControls,
  onOpenRules,
  onOpenImport,
  onRefreshAll,
  onExportOpml,
  onToggleManage,
  onChangeColorScheme,
  onChangePreset
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  feeds: readonly Feed[];
  articles?: readonly Article[];
  onSelectView: (view: SmartView) => void;
  onSelectFeed: (feedId: string) => void;
  onSelectArticle?: (articleId: string) => void;
  onOpenControls: () => void;
  onOpenRules?: () => void;
  onOpenImport: () => void;
  onRefreshAll?: () => void;
  onExportOpml?: () => void;
  onToggleManage?: () => void;
  onChangeColorScheme?: (scheme: ColorSchemePreference) => void;
  onChangePreset?: (preset: ThemePreset) => void;
}) {
  const run = (fn: () => void) => {
    fn();
    onOpenChange(false);
  };
  const searchableArticles = articles.filter((a) => !a.isArchived);

  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      className="rounded-2xl border border-[var(--lantern-hairline-strong)] bg-[var(--lantern-canvas)] shadow-[var(--lantern-shadow-float)]"
    >
      <CommandInput placeholder="搜索视图、文章、订阅源或快捷操作…" />
      <CommandList>
        <CommandEmpty>未找到匹配项。</CommandEmpty>
        <CommandGroup heading="阅读视图">
          <CommandItem onSelect={() => run(() => onSelectView("home"))}>
            切换到「首页 · 今日天幕」
          </CommandItem>
          <CommandItem onSelect={() => run(() => onSelectView("unread"))}>
            切换到「全部未读」
          </CommandItem>
          <CommandItem onSelect={() => run(() => onSelectView("today"))}>
            切换到「今日精选」
          </CommandItem>
          <CommandItem onSelect={() => run(() => onSelectView("starred"))}>
            切换到「星标」
          </CommandItem>
          <CommandItem onSelect={() => run(() => onSelectView("all"))}>
            切换到「全部文章」
          </CommandItem>
        </CommandGroup>
        <CommandSeparator />
        <CommandGroup heading="快捷操作">
          {onRefreshAll ? (
            <CommandItem onSelect={() => run(onRefreshAll)}>
              刷新全部订阅 (R)
            </CommandItem>
          ) : null}
          {onChangeColorScheme ? (
            <>
              <CommandItem onSelect={() => run(() => onChangeColorScheme("light"))}>
                切换为浅色模式
              </CommandItem>
              <CommandItem onSelect={() => run(() => onChangeColorScheme("dark"))}>
                切换为深色模式
              </CommandItem>
              <CommandItem onSelect={() => run(() => onChangeColorScheme("system"))}>
                外观跟随系统
              </CommandItem>
            </>
          ) : null}
          {onChangePreset
            ? THEME_PRESETS.map((item) => (
                <CommandItem
                  key={item.id}
                  onSelect={() => run(() => onChangePreset(item.id))}
                >
                  切换主题：{item.label}
                </CommandItem>
              ))
            : null}
          <CommandItem onSelect={() => run(onOpenControls)}>
            打开排版与 CSS 片段设置
          </CommandItem>
          {onOpenRules ? (
            <CommandItem onSelect={() => run(onOpenRules)}>
              打开声明式降噪规则
            </CommandItem>
          ) : null}
          <CommandItem onSelect={() => run(onOpenImport)}>
            导入 OPML 或添加订阅链接
          </CommandItem>
          {onExportOpml ? (
            <CommandItem onSelect={() => run(onExportOpml)}>
              导出 OPML 2.0 订阅备份
            </CommandItem>
          ) : null}
          {onToggleManage ? (
            <CommandItem onSelect={() => run(onToggleManage)}>
              切换订阅源管理与分组整理
            </CommandItem>
          ) : null}
        </CommandGroup>
        {onSelectArticle && searchableArticles.length > 0 ? (
          <>
            <CommandSeparator />
            <CommandGroup heading="文章搜索">
              {searchableArticles.slice(0, 20).map((article) => (
                <CommandItem
                  key={article.id}
                  onSelect={() => run(() => onSelectArticle(article.id))}
                >
                  {article.title}
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        ) : null}
        {feeds.length > 0 ? (
          <>
            <CommandSeparator />
            <CommandGroup heading="订阅源">
              {feeds.map((feed) => (
                <CommandItem
                  key={feed.id}
                  onSelect={() => run(() => onSelectFeed(feed.id))}
                >
                  {feed.title}
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        ) : null}
      </CommandList>
    </CommandDialog>
  );
}
