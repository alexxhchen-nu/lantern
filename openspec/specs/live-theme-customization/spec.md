# live-theme-customization Specification

## Purpose

TBD - created by archiving change stage1-web-reader-ui. Update Purpose after archive.

## Requirements

### Requirement: Layer 1 typography, calm-reading controls, and theme-ready token foundation
The application SHALL render on a pure-white cotton-paper textured default surface backed by `--lantern-*` semantic CSS variables ready for future themes, and SHALL provide a reading controls popover allowing instant adjustment of body typography modes (modern sans, editorial serif, LXGW WenKai), typography scale (`--p-scale` from 0.85 to 1.30), and the hide-unread-badges calm toggle while maintaining WCAG AA 4.5:1 contrast.

#### Scenario: Adjusting typography and calm controls updates the reader live
- **GIVEN** the user opens the reading controls popover in the web reader
- **WHEN** the user switches body typography to 宋韵画册 and adjusts `--p-scale`
- **THEN** the centered reading canvas typography updates immediately without reloading the page while keeping `--lantern-*` semantic tokens intact for future themes

### Requirement: Layer 2 Obsidian-style full-UI CSS snippets with safety rails
The application MUST allow users to create, toggle, and live-preview custom CSS snippets targeting the entire UI via stable `data-lantern-region` hooks, MUST strip HTML tags on save, and MUST disable all user snippets when `?safe_mode=1` is present in the URL.

#### Scenario: Live preview and safe-mode bypass of CSS snippets
- **GIVEN** a user creates and enables a CSS snippet targeting `[data-lantern-region="reader"]`
- **WHEN** the user saves the snippet
- **THEN** any embedded HTML tags are stripped and the sanitized CSS takes effect immediately across the interface
- **AND** reloading with `?safe_mode=1` disables all user CSS snippets and displays a safe-mode indicator
