import { useState } from "react";
import { CURATED_STARTER_PACKS } from "@lantern/app-state";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

export function WelcomeGallery({
  onSelectPack,
  onImportText
}: {
  onSelectPack: (packId: string) => void;
  onImportText: (raw: string) => number;
}) {
  const [importOpen, setImportOpen] = useState(false);
  const [rawInput, setRawInput] = useState("");
  const [importError, setImportError] = useState<string | null>(null);

  const handleImportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const count = onImportText(rawInput);
    if (count === 0) {
      setImportError("请粘贴有效的 OPML 内容，或以 http(s)://、rsshub:// 开头的订阅链接。");
      return;
    }
    setImportError(null);
    setRawInput("");
    setImportOpen(false);
  };

  return (
    <section
      data-lantern-screen="welcome"
      className="grid min-h-screen place-items-center bg-[var(--lantern-canvas)] px-6 py-12"
    >
      <div className="grid w-full max-w-[840px] grid-cols-1 items-center gap-12 md:grid-cols-[300px_minmax(0,1fr)] md:gap-14">
        <div className="lantern-welcome-media mx-auto w-full max-w-[300px]">
          <img
            src="/brand/lantern-trio.webp"
            alt="素宣纯净三灯组"
            loading="eager"
            className="block w-full bg-transparent object-contain"
          />
        </div>

        <div className="lantern-welcome-copy">
          <h1
            className="mb-3 text-[2rem] font-semibold leading-[1.24] tracking-[-0.025em] text-[var(--lantern-ink-title)]"
            style={{ fontFamily: "var(--lantern-font-display)", textWrap: "balance" }}
          >
            先点亮几盏你喜欢的灯
          </h1>
          <p className="mb-7 text-[15px] leading-[1.8] text-[var(--lantern-ink-muted)]">
            没有算法强塞的霓虹流。每一篇你订阅的文章，都是远方点亮、安静升上你天空的一盏孔明灯。
          </p>

          <div className="mb-6 border-t border-[var(--lantern-hairline)]">
            {CURATED_STARTER_PACKS.map((pack) => (
              <div
                key={pack.id}
                className="flex items-center justify-between gap-4 border-b border-[var(--lantern-hairline)] py-3.5"
              >
                <div className="min-w-0">
                  <div
                    className="text-[16px] font-semibold text-[var(--lantern-ink-title)]"
                    style={{ fontFamily: "var(--lantern-font-display)" }}
                  >
                    {pack.title}
                  </div>
                  <div className="mt-0.5 text-[12.5px] text-[var(--lantern-ink-muted)]">
                    {pack.subtitle}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectPack(pack.id)}
                  className={`lantern-press shrink-0 rounded-full px-3.5 py-1.5 text-[12.5px] font-medium ${
                    pack.featured
                      ? "bg-[var(--primary)] text-[var(--primary-foreground)]"
                      : "border border-[var(--lantern-hairline-strong)] bg-[var(--lantern-canvas)] text-[var(--lantern-ink-title)] hover:bg-[var(--lantern-surface-hover)]"
                  }`}
                >
                  {pack.featured ? "一键点亮" : "点亮"}
                </button>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setImportOpen(true)}
            className="lantern-press group inline-flex items-center gap-1 text-[13px] text-[var(--lantern-ink-muted)] underline underline-offset-4 hover:text-[var(--lantern-ink-title)]"
          >
            已有订阅列表？导入 OPML 或粘贴订阅链接
            <span
              aria-hidden="true"
              className="inline-block transition-transform duration-200 group-hover:translate-x-0.5"
            >
              →
            </span>
          </button>
        </div>
      </div>

      <Dialog open={importOpen} onOpenChange={setImportOpen}>
        <DialogContent className="bg-[var(--lantern-canvas)] sm:max-w-lg">
          <DialogHeader>
            <DialogTitle
              className="text-lg font-semibold text-[var(--lantern-ink-title)]"
              style={{ fontFamily: "var(--lantern-font-display)" }}
            >
              导入 OPML 或订阅链接
            </DialogTitle>
            <DialogDescription className="text-[13px] text-[var(--lantern-ink-muted)]">
              粘贴 OPML XML 内容，或每行一条 http(s):// / rsshub:// 订阅地址。
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleImportSubmit} className="space-y-3">
            <textarea
              aria-label="OPML 或订阅链接输入"
              value={rawInput}
              onChange={(e) => setRawInput(e.target.value)}
              rows={5}
              placeholder={"rsshub://sspai/matrix\nhttps://example.com/feed.xml"}
              className="w-full rounded-xl border border-[var(--lantern-hairline-strong)] bg-[var(--lantern-surface-soft)] p-3 font-mono text-xs text-[var(--lantern-ink-title)] outline-none focus:border-[var(--lantern-ink-title)]"
            />
            {importError ? (
              <p role="alert" className="text-xs text-[var(--lantern-seal)]">
                {importError}
              </p>
            ) : null}
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setImportOpen(false)}
              >
                取消
              </Button>
              <Button type="submit" size="sm" className="rounded-full">
                导入并开始阅读
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}
