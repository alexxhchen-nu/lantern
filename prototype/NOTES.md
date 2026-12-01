# 清流 RSS reader — clickable prototype (NOTES)

Open `index.html` directly (works from `file://`) or serve the folder: `python3 -m http.server`. Single file, vanilla HTML/CSS/JS, **no network of any kind** (CSP: `connect-src 'none'; img-src data:`), system fonts with Chinese stacks. Light only. Desktop only (min-width 960px; checked at 1440 / 1280 / 1024).

Rebuild: `python3 build.py` (assembles `index.html` from `src/`, embeds `sample.opml`). Re-verify: `node verify.js && python3 contrast.py` (needs Playwright; see below).

## REAL vs FAKED

| Feature | Real | Faked |
|---|---|---|
| Frosted glass | Real `backdrop-filter: blur(22px) saturate(1.6)` (Lucid values), verified applied in Chromium; `@supports not` → opaque fallback; `prefers-reduced-transparency` → opaque | — |
| Feed list | Groups collapse/expand (aria-expanded), unread counts computed from data, 全部/未读/星标 smart views, select feed/group, add/import update the tree | Group/feed names and URLs are from `/workspace/opml/qiaomu-zh-feeds.opml` (names/URLs only); 2 `rsshub://` feeds come from `bilibili-tech.opml` route ids only |
| Articles | Timeline, unread dot, filter 仅未读, star, mark read/unread, mark all read, auto-mark-read on open, j/k/s/m/o keys, A−/A+ font size | **All 27 articles are invented** (labelled 示例文章 in the reader). Thumbnails/hero are flat placeholder tiles. Times are relative to page load. State is in memory only — reload resets it |
| 打开原文 | Real `<a target=_blank rel="noopener noreferrer">` | Points to the feed's **site homepage** (articles are fake). Disabled for 公众号 feeds (no web URL) |
| OPML import | **Real** client-side `DOMParser` parse of the uploaded/dropped file, nested outlines → groups (`A / B`), feeds without a group → 未分组, dedupe vs existing feeds by normalised URL, per-feed/per-group checkboxes, preview counts, merge into existing group by name, error states (invalid XML, no `<opml>`, no feeds). Built-in "试用示例" button uses an embedded copy of `sample.opml` (so it works from `file://`) | Imported feeds have **no articles** (no fetching) |
| Secret hygiene | On import, query params named key/token/access_key/api_key/code are **stripped** from `xmlUrl` and a notice is shown (sample.opml contains one fake `key=PLACEHOLDER…` to demo this) | — |
| `rsshub://` | Real parsing/validation: empty route, whitespace/illegal chars, bad namespace, namespace-only (warning), duplicate, http(s) pass-through, bad scheme. Resolves live to `<instance>/<route>`; preview adds `?key=••••••` when a key is set | Adding a feed does **not** fetch; it creates a placeholder article saying so |
| Settings | Instance URL validation (scheme, no path/query, http-warning, trailing-slash normalisation) drives all resolution; ACCESS_KEY is a masked `type=password` field with show/hide | "测试连接" is **mocked** (600ms timer; warns when key empty, "ok" otherwise) — no request is sent. ACCESS_KEY is held in JS memory only: not in localStorage/sessionStorage/cookies/DOM text, never shown in previews. Placeholder text only; **no real key anywhere in the files** |
| Dialogs | Native `<dialog>` (focus trap, Esc, backdrop click closes, focus returns to the trigger) | — |

Not built (out of scope for this prototype): search, folders drag-drop/reorder, unsubscribe/edit feed, OPML export, full-text fetching, offline persistence, mobile/narrow layout, dark mode, sync.

## Verification (all run against a local `http.server`, Playwright + Chromium 1255)
- `verify.js`: **77/77 checks pass** — backdrop-filter support & values, group collapse, select feed/group, open article, star, mark read/unread, filter, j/k/s/m, mark-all-read, OPML (invalid / empty / sample.opml upload → preview → untick → import), add `rsshub://` (error/warn/dup/valid → add), settings (validation, mask, preview never shows key, mock test, save), key not persisted anywhere, Esc/focus return, keyboard focus ring, **zero external requests (every request is same-origin)**, **zero console errors / page errors / CSP violations**, 1024 no horizontal overflow, `file://` load works. Results: `verify-results.json`.
- `contrast.py`: text colour (alpha-composited) vs the **actual rendered pixels behind each text run** (screenshot with text hidden), 5 states (overview, reading, OPML preview, add dialog, settings): **191 distinct text runs, 0 below 4.5:1** (lowest 5.1:1). Excludes aria-hidden decorative letters and disabled controls. Results: `contrast-results.json`.
- Not run: Lighthouse, real Safari/Firefox (backdrop-filter is supported there, untested), real Chinese system fonts other than Noto Sans CJK SC on this box.

## Screenshots (`shots/`)
`01-overview-{1440,1280}.png`, `02-reading-{1440,1280,1024}.png`, `03-opml-import-*.png`, `04-add-rsshub-*.png`, `05-settings-*.png`, `06-overview-1024.png`. (Dialog shots show the ACCESS_KEY field with the fake text `demo-not-a-real-key`, masked as dots.)

## References / tokens
See `reference-lock.md` (Lucid v2.0.0 real tokens; uizze primary FreshRSS + 2 borrowed details).
