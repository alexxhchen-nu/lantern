# Third-party notices

Lantern itself is MIT-licensed (see [LICENSE](LICENSE)). The following
third-party work is referenced, not vendored as source, except where noted.

## Lucid (Obsidian theme)

Visual tokens used in the clickable prototype and in the early Folo CSS drafts
under `design/` — accent `#3d8fe6`, secondary `#4ecdc4`, radius `9px`,
`backdrop-filter: blur(22px) saturate(1.6)`, and related light-theme ink and
pane colors — were taken from **Lucid v2.0.0** by Subhadip:

- Repository: https://github.com/bsbbera/lucid-obsidian
- License: MIT (see that repository's `LICENSE`)
- Community page: https://community.obsidian.md/themes/lucid

This repository does **not** include a copy of Lucid's `theme.css`. The
prototype does not load Lucid as a stylesheet; it reuses extracted token
values. The `design/` drafts do not copy Lucid's Obsidian selectors.

## Other references (no code copied)

Mechanism research in `research/` cites open-source readers (Folo, Fluent
Reader, NetNewsWire, Miniflux, FreshRSS) and public product docs (Inoreader,
Feedly, Readwise Reader, Reeder, RSSHub). Those projects keep their own
licenses. No installers, binaries, ASAR extracts, or shallow clones of their
source are included here.

Layout references for the prototype came from public UI captures on
[uizze](https://uizze.com/) (primarily FreshRSS). See
`prototype/reference-lock.md`.
