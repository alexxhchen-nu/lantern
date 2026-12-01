# Lantern — a frosted-glass RSS reader

Lantern is a light, frosted-glass RSS reader inspired by the
[Lucid](https://github.com/bsbbera/lucid-obsidian) Obsidian theme (frosted
panels, soft highlights, hairline borders). It is meant to replace Folo for
everyday reading in Chinese, with first-class `rsshub://` support for a
self-hosted [RSSHub](https://docs.rsshub.app/) instance.

**Status: clickable prototype.** The UI is a single local HTML file. Nothing
here is deployed, and nothing is fetched from the network.

## 中文简介

Lantern（灯笼）是一个浅色、白色半透明毛玻璃风格的 RSS 阅读器，视觉对齐
Obsidian 的 Lucid 主题。当前仓库里是可点击原型：打开
[`prototype/index.html`](prototype/index.html) 即可试用。订阅不会真正抓取，
文章都是编的示例。界面文案目前仍是中文，产品名在原型里仍显示为「清流」
（定名前的称呼），文档和仓库名已经改用 Lantern。

## 工作方式 / How we work

本仓库用 [OpenSpec](https://github.com/Fission-AI/OpenSpec) 做规格驱动开发。
流程是：探索 → 提案 → 审阅批准 → 应用 → 归档。变更写在
[`openspec/changes/`](openspec/changes/)；归档后，主规格落在
[`openspec/specs/`](openspec/specs/)。开始前先读 [`AGENTS.md`](AGENTS.md)。
没有经过审阅的 OpenSpec 变更不要写功能代码（可先提案，然后停下来等批准）。
在分支上工作并开 PR，不要推 `main`，不要合并。每次结束前必须在
[`WORKLOG.md`](WORKLOG.md) 追加一条记录。决策记在 [`docs/adr/`](docs/adr/)。
文档用中英双语（中文在前，或中英并列）。

We use [OpenSpec](https://github.com/Fission-AI/OpenSpec) for spec-driven
work: explore → propose → review and approve → apply → archive. Changes
live in [`openspec/changes/`](openspec/changes/); after archive, the source
of truth is [`openspec/specs/`](openspec/specs/). Read
[`AGENTS.md`](AGENTS.md) first. No feature code until an OpenSpec change
has been reviewed (propose, then stop for approval). Work on branches and
open PRs; never push to `main`, never merge. Append a
[`WORKLOG.md`](WORKLOG.md) entry before finishing. Record decisions in
[`docs/adr/`](docs/adr/). Docs are bilingual (Chinese first, or
side-by-side).

Claude Code 和 Cursor 用 `/openspec-propose`；Codex 用 `$openspec-propose`。
详见 [OpenSpec 快速入门](https://openspec.dev/docs/quickstart)。

In Claude Code and Cursor, use `/openspec-propose`. In Codex, use
`$openspec-propose`. See the
[OpenSpec quickstart](https://openspec.dev/docs/quickstart).

## Open the prototype

Just open [`prototype/index.html`](prototype/index.html) in a desktop browser
(or serve the folder: `python3 -m http.server`). It also works from `file://`.
Desktop only (checked at 1440 / 1280 / 1024; minimum width 960px). No build
step, no install, no network.

Screenshots: [`docs/screenshots/`](docs/screenshots/).

The in-prototype product name is still **清流**. That name was left unchanged
in the prototype files on purpose. Only this README and the other docs use
**Lantern**.

To rebuild the single file after editing `prototype/src/`:

```bash
python3 prototype/build.py
```

To re-run the original checks (needs Playwright and Chromium):

```bash
cd prototype && node verify.js && python3 contrast.py
```

## What's real vs mocked

| Feature | Real | Mocked |
|---|---|---|
| Frosted glass | Real `backdrop-filter: blur(22px) saturate(1.6)` (Lucid values), with opaque fallbacks | — |
| Feed list | Groups collapse/expand, unread counts, smart views (全部 / 未读 / 星标), add and import update the tree | Group and feed names come from a sample OPML |
| Articles | Timeline, star, mark read/unread, mark-all-read, j / k / s / m / o keys, font size | **All 27 articles are invented.** Thumbnails are placeholder tiles. State is in memory only — a reload clears it |
| OPML import | Real client-side parse, nested groups, dedupe, preview and checkboxes, secret-looking query params stripped | Imported feeds have no articles (nothing is fetched) |
| `rsshub://` | Real parse and validation; resolved to `<instance>/<route>` | Adding a feed does not fetch; it only creates a placeholder item |
| Settings | Instance URL validation; ACCESS_KEY is a masked field, held in memory only, never persisted | “测试连接” is a 600ms animation — no request is sent |
| Keyboard and dialogs | Native `<dialog>`, focus trap, Esc, j / k navigation | — |

A [Content Security Policy](prototype/index.html) locks the page down
(`connect-src 'none'`). Verification on the original prototype: 77/77
click-through checks and 191 contrast samples at or above 4.5:1. See
[`prototype/NOTES.md`](prototype/NOTES.md) and
[`prototype/verify-results.json`](prototype/verify-results.json).

## What's in this repository

```text
lantern/
  AGENTS.md           Rules for every coding agent (read this first)
  CLAUDE.md           Pointer to AGENTS.md
  WORKLOG.md          Reverse-chronological work log
  openspec/           OpenSpec config, specs, and changes
  .agents/skills/     Official OpenSpec workflow skills
  docs/adr/           Architecture Decision Records (MADR)
  docs/screenshots/   Prototype screenshots at 1440, 1280, and 1024
  prototype/          Clickable prototype (index.html plus source and checks)
  research/           Mechanism research (9 readers) and raw notes
  design/             Earlier Folo × Lucid CSS drafts (our own work)
  LICENSE             MIT, Copyright (c) 2026 Alex Chen
  THIRD-PARTY.md      Lucid attribution and other references
```

Third-party installers, binaries, ASAR extracts, and shallow clones used
during research are **not** in this repository.

## Roadmap (from the research)

Full write-up: [`research/rss-reader-mechanisms.md`](research/rss-reader-mechanisms.md)
(Chinese). In short:

1. **Stage 1 — browser front + a thin Cloudflare Worker proxy.** The UI stores
   data locally (IndexedDB or similar). The Worker validates destinations,
   caches, forwards conditional GET, and rate-limits.
2. **`ACCESS_KEY` is a Worker secret**, never held in the browser. The front
   end sends only its own access token to the Worker. Today's prototype still
   has a masked ACCESS_KEY field in memory — that should go away.
3. **`rsshub://` is stored raw** and resolved to the configured instance
   (default idea: a self-hosted RSSHub) only at fetch time, following Folo.
4. **Sync is an adapter.** Local-only first; later a Miniflux backend (for
   example on Dokploy) can be plugged in for fetch, dedupe, scheduling, and
   the official API.
5. **Theming in three layers**, modeled in part on NetNewsWire `.nnwtheme`
   packs:
   - CSS variables (sliders and color pickers in settings)
   - CSS snippets that can be toggled, like Obsidian
   - Theme packs: metadata + variables + CSS + a reading-pane template
6. **Rules, then hooks.** Start with declarative condition/action rules
   (fixed order: dedupe, filter, rules). If scripting is needed, use sandboxed
   JS hooks (FreshRSS-style names), not Lua. None of the nine readers studied
   uses Lua for appearance.

## Decisions already made

Alex has already chosen:

- Keep **three-line rows with thumbnails** in the timeline.
- Add a **serif font option** in the reading pane (not built in the current
  prototype).
- **Fetch through a Cloudflare Worker proxy** (not built in the current
  prototype).

These are not implemented in `prototype/index.html` yet.

## Flagged for a second look

The prototype uses `https://rsshub.botgrove.me` as the default RSSHub
instance hostname. That is Alex's public RSSHub instance hostname — no
access key, no query parameters.

The only key-like string in the tree is the obvious placeholder
`key=PLACEHOLDER-NOT-A-REAL-KEY` in [`prototype/sample.opml`](prototype/sample.opml),
which exists to demonstrate that import strips query parameters named
`key` / `token` / `access_key` / `api_key` / `code`.

## License

[MIT](LICENSE) © 2026 Alex Chen. Lucid token values are used by permission of
that theme's MIT license; see [THIRD-PARTY.md](THIRD-PARTY.md).
