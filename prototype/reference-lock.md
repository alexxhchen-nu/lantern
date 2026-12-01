# Reference lock — 清流 RSS reader prototype

Written 2026-12-01 (America/Chicago). Flow followed: `ui-design-stack` (frame → uizze references → tokens → build → verify).

## 1. Frame
- **Screen**: 3-pane RSS reader (feed list · article timeline · reading pane) + 3 dialogs (OPML import, add feed w/ `rsshub://`, RSSHub settings).
- **User**: Alex, reads Simplified Chinese long-form; replacing Folo; Obsidian theme = Lucid.
- **Primary action**: scan the timeline, read one article, mark/star. **Decision needing evidence**: how a dense feed list + collapsible groups + smart views should be organised, and how to pair list/detail.
- **Constraint outranking everything**: Lucid look (light, white translucent frosted glass).

## 2. Lucid theme — REAL tokens found (not approximated)
Alex's own GitHub (`alexxhchen-nu`, searched read-only via cursor-github `search_repositories`: `user:alexxhchen-nu lucid` → 0 repos; `… obsidian` → 9 private vault repos) does **not** host Lucid. His `jk-vault/.obsidian/themes/` contains Baseline, Blue Topaz, Border, Cupertino, ITS Theme, Minimal, Notation, Nous Research, Still, Willemstad — no Lucid folder there.
Lucid is the public community theme **Lucid v2.0.0 by Subhadip (bsbbera), MIT**:
- Repo: https://github.com/bsbbera/lucid-obsidian (file `theme.css`, `manifest.json`)
- Community page: https://community.obsidian.md/themes/lucid
- Prior on-box work reused/confirmed: `/workspace/folo-lucid/lucid-glass.css`, `folo-white-glass.user.css` (another bot already extracted the same tokens; I re-verified every value below against the upstream `theme.css`, copy kept at `ref/lucid-theme.upstream.css`).

Extracted from `body.theme-light` / `:root` (theme.css lines ~1067–1330):

| Token | Lucid value | Used for |
|---|---|---|
| `--mwg-accent` | `#3d8fe6` | decorative only (unread dot, active bar, focus glow) |
| `--mwg-accent-2` | `#4ecdc4` | background orb |
| accent default-light (Style Settings) | `#2a5fd6` | primary button fill (white text 5.7:1) |
| `--mwg-code-fg` (light) | `#1f5fd0` | accent as text (5.9:1 on white) |
| `--mwg-text` | `#10203a` | body text |
| `--mwg-muted` / `--mwg-faint` | `rgba(16,32,58,.66)` / `.45` | **deviation**: muted raised to `.74` for AA on tinted glass; faint never used for text |
| `--mwg-pane / pane-2 / editor / ribbon / bg-0` | `#f3f6f9 / #f7f9fb / #fff / #e6ebf3 / #eef2f7` | page background ramp |
| `--mwg-border / -2 / -strong` | text-colour mixed 8% / 16% / 22% | 1px hairlines |
| `--mwg-radius` | `9px` (+3 = 12, +5 = 14) | `--r / --r-m / --r-l` |
| `--mwg-shadow-card` | `0 6px 22px rgba(20,18,14,.10)` | panels (I use .08) |
| `--mwg-shadow-pop` | `0 1px 2px rgba(20,18,14,.06), 0 20px 50px rgba(20,18,14,.14)` | dialogs |
| infobox frost | `backdrop-filter: blur(22px) saturate(1.6)` over `pane-2 @ 60%` | all glass panels, blockquote |
| `--mwg-card-blur` | `16px` (declared, unused by v2 card skins) | not used |
| fonts | body `'Segoe UI', system-ui, -apple-system, Roboto`; heading `'Segoe UI Variable Display'`; mono `'JetBrains Mono'` | same stacks + Chinese fallbacks (PingFang SC, Hiragino Sans GB, Microsoft YaHei, Noto Sans CJK SC) |
| motion | ease `cubic-bezier(.32,.72,0,1)`, fast `150ms`, base `240ms` | transitions |
| heading weight / spacing | `500`, `-0.01em` | headings (CJK headings use 600/650, spacing 0 — Lucid's 500 is thin for Han glyphs) |

Glass recipe not in Lucid but already used by Alex's other drafts (`folo-white-glass.user.css`): pane bg `rgba(255,255,255,.42–.55)`, edge `rgba(255,255,255,.70)`, inner top highlight `inset 0 1px 0 rgba(255,255,255,.80)`, backdrop = soft blue/teal radial blobs on `#eef4fb→#e8f1f8`. Reused as-is (`--glass .55`, edge `.72`, highlight `.80`).

## 3. uizze references (primary source) — what each is and what we took

uizze has **no** capture of Reeder / NetNewsWire / Readwise Reader / Feedbin / Inoreader / Folo; the only true RSS-reader capture is FreshRSS. No true 3-pane RSS capture with a reading pane exists in the catalogue, so the reading pane is composed from a generic list/detail split reference. (Queries run: "RSS reader three-pane feed list article timeline reading pane", "Folo feed reader unread articles sidebar", "Readwise Reader inbox feed articles reading view", "email inbox message list with reading pane split view".)

### PRIMARY — FreshRSS · Main stream reader workspace
https://uizze.com/packs/8b436f3a-7232-4a32-a850-ade625ade24e  (live source demo.freshrss.org, captured 2026-11-07)
Visible facts: left sidebar = three smart views at top (Main stream / Important feeds / Favourites (0)) then collapsible category rows (My labels, Blogs, Comics, FreshRSS) with chevrons; content = chronological rows `source · title · timestamp`, hairline row separators, active sidebar item bold + highlighted; text `#000`, muted `#666`.

**Traits KEPT (4):**
1. Smart views pinned at the top of the sidebar, above the grouped feed tree (→ 全部 / 未读 / 星标).
2. Collapsible category rows with a chevron toggle, independent from selecting the category (→ chevron button + separate group button).
3. Row anatomy leads with the source name, then title, with the timestamp right-aligned (→ `.rmeta` + `time`).
4. Hairline separators between rows and a plainly highlighted active item (→ 1px `--border` between rows; selected row = brighter glass + 3px accent bar).

**NOT copied:** its flat opaque white/grey chrome, top search bar, icon-only toolbar, single-line density, blue underlined source links.

### Borrowed detail 1 — LabTether · Device alerts (list + detail split)
https://uizze.com/packs/07241089-1dfc-4087-9532-e8ecf7c4ffdd
Visible fact: narrow left list with date right-aligned and a grey highlighted selected row inside a rounded card, detail card on the right with title-then-meta header.
Decision informed: list/detail as two separate rounded cards with a gap (→ our separate glass panes, 12px gap, 14px radius) and the selected-row treatment. Not copied: its alert severity colours, tabs, sidebar nav.

### Borrowed detail 2 — Texure · Inbox workspace
https://uizze.com/packs/b8fb8a95-cfdd-48ad-804c-9700ff4f4a38
Visible fact: leading unread dot on rows, "Unread only" toggle and "Mark all read" in the list header, hairline-divided rows.
Decision informed: unread = small leading dot + bolder title; filter + "全部标为已读" in the timeline header. Not copied: its green brand colour, avatars, snooze/archive actions.

### Seen, not used
- OpenFeed (https://uizze.com/packs/bc8faa0c-d47c-4d28-b1f9-caa6fac49b4c) — 3-column social feed with link-preview card; too social-media; only confirmed that a 3-column desktop layout with a left nav is expected.
- The Guardian iOS technology feed (https://uizze.com/packs/d8c52440-b1b4-429f-8a93-f4db19f45fa9) — thumbnail-left rows with serif headings; informed the *optional* thumbnail only (we put it right, 68px, and pastel — not copied).

## 4. Tokens actually in `index.html`
See `:root` at the top of `index.html` (each line is commented with its Lucid source). Type scale: UI 14px/1.5; list title 14.5/1.45 (700 unread, 500 read); reader 17px/1.95, `letter-spacing:.015em`, measure ≤ 680px (≈ 38–40 汉字/line), paragraph gap 1.1em, left-aligned (no justify), h1 28/1.4, h2 21/1.5. Spacing ~4/8/12/16 grid. Radii 9/12/14. One accent family (blue) + semantic green/gold/red only in validation messages.

## 5. Self-review vs this lock (uizze-slop check) — ranked drift found and fixed
1. **Hero image block dominated the reading pane** (200px saturated gradient tile = generic "AI placeholder" look; pushed the first paragraph below the fold). → shrunk to 132px, flat pastel + ink glyph; list thumbnails also flat pastel (no gradients). Fixed.
2. **Contrast failures found by measuring real rendered pixels behind text** (not by eyeballing): blue tag chips `示例文章` 4.34:1 and `rsshub` badge 3.37:1 on tinted glass. → text `#17459c`; now ≥5.1:1. Placeholder text was 4.2:1 → alpha .68. Fixed; final scan: 191 text runs, 0 fails.
3. **Redundant count**: `全部` and `未读` both showed the same number. → `全部` shows none (FreshRSS also shows unread only on filtered views). Fixed.
4. **Bug**: OPML preview summary rendered the literal word "null" (spread of a null child). Fixed.
5. **Open-original link looked like a text link** (underline) inside the primary button. Fixed.
6. Remaining deliberate divergence: rows are 3-line + thumbnail (vs FreshRSS single line) because Chinese snippets are the main scanning cue; list density is a question for Alex.
