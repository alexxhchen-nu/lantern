export function EmptySkyState({
  onShowAllRead
}: {
  onShowAllRead: () => void;
}) {
  return (
    <div
      data-lantern-empty="true"
      className="grid h-full min-h-[420px] place-items-center px-6 text-center"
    >
      <div className="max-w-[340px]">
        <img
          src="/brand/lantern-solitary.webp"
          alt="素宣水彩内光独灯"
          loading="eager"
          className="lantern-breathe mx-auto mb-6 aspect-square w-[210px] rounded-2xl object-cover"
        />
        <h2
          className="mb-2 text-[22px] font-semibold text-[var(--lantern-ink-title)]"
          style={{ fontFamily: "var(--lantern-font-display)" }}
        >
          天空清朗，歇一会儿
        </h2>
        <p className="mb-5 text-[13.5px] leading-[1.75] text-[var(--lantern-ink-muted)]">
          此刻的灯都看完了。你也可以随时点亮新的订阅源，或重温已读文章。
        </p>
        <button
          type="button"
          onClick={onShowAllRead}
          className="lantern-press rounded-full border border-[var(--lantern-hairline-strong)] bg-[var(--lantern-canvas)] px-4 py-1.5 text-[12.5px] font-medium text-[var(--lantern-ink-title)] hover:bg-[var(--lantern-surface-hover)]"
        >
          浏览全部文章
        </button>
      </div>
    </div>
  );
}
