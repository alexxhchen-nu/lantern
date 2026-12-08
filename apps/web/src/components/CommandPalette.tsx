import type { Feed } from "@lantern/protocol";
import type { ColorSchemePreference, SmartView } from "@lantern/app-state";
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
  onSelectView,
  onSelectFeed,
  onOpenControls,
  onOpenImport,
  onRefreshAll,
  onChangeColorScheme
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  feeds: readonly Feed[];
  onSelectView: (view: SmartView) => void;
  onSelectFeed: (feedId: string) => void;
  onOpenControls: () => void;
  onOpenImport: () => void;
  onRefreshAll?: () => void;
  onChangeColorScheme?: (scheme: ColorSchemePreference) => void;
}) {
  const run = (fn: () => void) => {
    fn();
    onOpenChange(false);
  };

  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      className="rounded-2xl border border-[var(--lantern-hairline-strong)] bg-[var(--lantern-canvas)] shadow-[var(--lantern-shadow-float)]"
    >
      <CommandInput placeholder="搜索视图、订阅源或快捷操作…" />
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
            切换到「朱印收藏」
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
          <CommandItem onSelect={() => run(onOpenControls)}>
            打开排版与 CSS 片段设置
          </CommandItem>
          <CommandItem onSelect={() => run(onOpenImport)}>
            导入 OPML 或添加订阅链接
          </CommandItem>
        </CommandGroup>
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
