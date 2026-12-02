import { SegmentedControl } from "glisse";
import type { Article, ThemeSnippet } from "@lantern/protocol";
import { LanternProvider, useReadingSelection, type LanternPorts, type SmartView } from "@lantern/app-state";
import { Button } from "@/components/ui/button";
import { SnippetHost } from "./components/SnippetHost";

const SAMPLE_ARTICLES: Article[] = [
  {
    id: "sample-1",
    feedId: "feed-1",
    guid: "sample-1",
    title: "象牙白纸面上的留白秩序：Lantern 阶段 1 骨架就绪",
    url: "https://example.com/lantern-stage1",
    author: "Lantern",
    summary: "四共享包加双独立 Worker 骨架，遵循 DESIGN.md 象牙白画册令牌与 Glisse 液态玻璃组件。",
    contentHtml: "",
    thumbnailUrl: null,
    publishedAt: 1796234400000,
    isRead: false,
    isStarred: false
  }
];

function LanternShell({
  initialSnippets = [],
  search
}: {
  initialSnippets?: readonly ThemeSnippet[];
  search?: string;
}) {
  const { view, setView, visibleArticles, activeArticle, selectArticle } =
    useReadingSelection(SAMPLE_ARTICLES);

  return (
    <div className="min-h-screen bg-[var(--lantern-canvas)] text-[var(--lantern-ink-body)]">
      <SnippetHost snippets={initialSnippets} search={search} />

      <header
        data-lantern-region="toolbar"
        className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-[var(--lantern-hairline)] bg-[var(--lantern-glass)] px-6 backdrop-blur-xl"
      >
        <div className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="grid h-6 w-6 place-items-center rounded-[7px] bg-[var(--lantern-seal)] text-xs text-[#fffef8]"
            style={{ fontFamily: "var(--lantern-font-display)" }}
          >
            灯
          </span>
          <span
            className="text-base font-semibold tracking-tight text-[var(--lantern-ink-title)]"
            style={{ fontFamily: "var(--lantern-font-display)" }}
          >
            Lantern
          </span>
        </div>

        <SegmentedControl
          aria-label="阅读视图切换"
          value={view}
          onValueChange={(next) => setView(next as SmartView)}
          items={[
            { value: "unread", label: "全部未读" },
            { value: "today", label: "今日精选" },
            { value: "starred", label: "朱印收藏" }
          ]}
        />

        <Button size="sm" variant="default" className="rounded-full">
          添加订阅
        </Button>
      </header>

      <main className="mx-auto grid min-h-[calc(100vh-3.5rem)] max-w-[1380px] grid-cols-[224px_330px_1fr]">
        <aside
          data-lantern-region="sidebar"
          className="border-r border-[var(--lantern-hairline)] px-3.5 py-5"
        >
          <p className="px-2.5 pb-2 text-xs text-[var(--lantern-ink-muted)]">阅读视图</p>
          <ul className="space-y-1 text-sm">
            <li className="flex items-center justify-between rounded-lg bg-[var(--lantern-surface-soft)] px-2.5 py-2 font-medium text-[var(--lantern-accent)]">
              <span>全部未读</span>
              <span className="tabular-nums text-xs">{visibleArticles.length}</span>
            </li>
          </ul>
        </aside>

        <section
          data-lantern-region="timeline"
          className="border-r border-[var(--lantern-hairline)] px-4 py-5"
        >
          <p className="px-2.5 pb-3 text-xs tabular-nums text-[var(--lantern-ink-muted)]">
            时间线 · 三行带缩略图
          </p>
          <div className="space-y-1.5">
            {visibleArticles.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => selectArticle(item.id)}
                className="grid w-full grid-cols-[minmax(0,1fr)_56px] gap-3 rounded-[14px] bg-[var(--lantern-surface-soft)] p-3 text-left"
              >
                <div className="min-w-0">
                  <div className="mb-1 flex items-center gap-1.5 text-xs text-[var(--lantern-ink-muted)]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--lantern-accent)]" />
                    <span>{item.author ?? "Lantern"}</span>
                  </div>
                  <div
                    className="line-clamp-2 text-sm font-semibold text-[var(--lantern-ink-title)]"
                    style={{ fontFamily: "var(--lantern-font-display)" }}
                  >
                    {item.title}
                  </div>
                  <div className="mt-1 truncate text-xs text-[var(--lantern-ink-muted)]">
                    {item.summary}
                  </div>
                </div>
                <div
                  className="grid h-14 w-14 place-items-center rounded-xl border border-[var(--lantern-hairline)] bg-[var(--lantern-canvas)] text-sm text-[var(--lantern-accent)]"
                  style={{ fontFamily: "var(--lantern-font-display)" }}
                >
                  瓷
                </div>
              </button>
            ))}
          </div>
        </section>

        <section data-lantern-region="reader" className="px-14 py-10">
          {activeArticle ? (
            <article className="max-w-[39rem]">
              <h1
                className="mb-3 text-[2rem] font-semibold leading-[1.28] tracking-[-0.02em] text-[var(--lantern-ink-title)]"
                style={{ fontFamily: "var(--lantern-font-display)", textWrap: "balance" }}
              >
                {activeArticle.title}
              </h1>
              <p className="mb-6 border-b border-[var(--lantern-hairline)] pb-5 text-xs tabular-nums text-[var(--lantern-ink-muted)]">
                {activeArticle.author ?? "Lantern"} · MockFetcher 离线骨架模式
              </p>
              <p
                className="text-base leading-[1.84] text-[var(--lantern-ink-body)]"
                style={{ fontFamily: "var(--lantern-font-body)", textWrap: "pretty" }}
              >
                {activeArticle.summary}
              </p>
            </article>
          ) : (
            <p className="text-sm text-[var(--lantern-ink-muted)]">当前视图暂无文章。</p>
          )}
        </section>
      </main>
    </div>
  );
}

export function App({
  ports,
  initialSnippets,
  search
}: {
  ports: LanternPorts;
  initialSnippets?: readonly ThemeSnippet[];
  search?: string;
}) {
  return (
    <LanternProvider ports={ports}>
      <LanternShell initialSnippets={initialSnippets} search={search} />
    </LanternProvider>
  );
}
