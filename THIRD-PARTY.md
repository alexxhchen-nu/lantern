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

## Cal Sans (SIL Open Font License 1.1)

Display and UI headings bundle the single-weight `CalSans-SemiBold.ttf` typeface synced from [alexxhchen-nu/lantern-ios](https://github.com/alexxhchen-nu/lantern-ios) (`Lantern/Fonts/`):

- Upstream project: [calcom/font](https://github.com/calcom/font) (`Copyright 2021 The Cal Sans Project Authors`)
- Bundled files: [`apps/web/public/fonts/CalSans-SemiBold.ttf`](apps/web/public/fonts/CalSans-SemiBold.ttf) and [`apps/web/public/fonts/CalSans-OFL.txt`](apps/web/public/fonts/CalSans-OFL.txt)
- License: SIL Open Font License, Version 1.1 (see `apps/web/public/fonts/CalSans-OFL.txt`)

## Other references (no code copied)

Mechanism research in `research/` cites open-source readers (Folo, Fluent
Reader, NetNewsWire, Miniflux, FreshRSS) and public product docs (Inoreader,
Feedly, Readwise Reader, Reeder, RSSHub). Those projects keep their own
licenses. No installers, binaries, ASAR extracts, or shallow clones of their
source are included here.

Layout references for the prototype came from public UI captures on
[uizze](https://uizze.com/) (primarily FreshRSS). See
`prototype/reference-lock.md`.
