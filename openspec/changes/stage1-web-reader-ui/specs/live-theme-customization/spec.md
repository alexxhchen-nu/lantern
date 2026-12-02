# Live Theme Customization Specification

## ADDED Requirements

### Requirement: Layer 1 visual preset, typography, and glass controls
The application SHALL provide a theme and reading controls panel allowing instant switching between the three official zhongguose light presets (宣纸象牙白, 天青月白, 竹月藕荷), three body font modes (modern sans, editorial serif, LXGW WenKai), typography scale (`--p-scale` from 0.85 to 1.30), and glass translucency, while maintaining WCAG AA 4.5:1 contrast.

#### Scenario: Switching zhongguose preset updates all regions live
- **GIVEN** the user opens the theme controls panel in the web reader
- **WHEN** the user selects the 天青月白 preset and switches body typography to 宋韵画册
- **THEN** the semantic theme tokens update immediately across the toolbar, sidebar, timeline, and reader without reloading the page

### Requirement: Layer 2 Obsidian-style full-UI CSS snippets with safety rails
The application MUST allow users to create, toggle, and live-preview custom CSS snippets targeting the entire UI via stable `data-lantern-region` hooks, MUST strip HTML tags on save, and MUST disable all user snippets when `?safe_mode=1` is present in the URL.

#### Scenario: Live preview and safe-mode bypass of CSS snippets
- **GIVEN** a user creates and enables a CSS snippet targeting `[data-lantern-region="reader"]`
- **WHEN** the user saves the snippet
- **THEN** any embedded HTML tags are stripped and the sanitized CSS takes effect immediately across the interface
- **AND** reloading with `?safe_mode=1` disables all user CSS snippets and displays a safe-mode indicator
