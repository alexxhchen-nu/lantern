# home-sky-overview Specification

## Purpose

TBD - created by archiving change stage1-inapp-home-sky. Update Purpose after archive.

## Requirements

### Requirement: In-app Home Sky overview entry in sidebar and command palette
When the user has active subscriptions, the workspace SHALL provide a top-level Home Sky ("首页") entry in the sidebar and command palette that displays an editorial overview of the user's sky on the pure-white textured canvas.

#### Scenario: Switching to Home Sky renders editorial overview without right queue clutter
- **GIVEN** the user has at least one active subscription in the web reader
- **WHEN** the user selects "首页" in the sidebar or via the command palette
- **THEN** the main canvas switches to the Home Sky overview displaying a calm transparent lantern header and the user's articles in an editorial layout without forcing a cramped single-article view

### Requirement: Editorial multi-column, card, and list layout switching with covers hidden by default
The Home Sky overview MUST allow switching between editorial multi-column (separated by subtle vertical hairlines), card grid, and compact list layouts, and SHALL keep article cover images hidden by default until the user enables the cover toggle.

#### Scenario: Default Home Sky hides article covers and switches layouts cleanly
- **GIVEN** the user is viewing the Home Sky overview with default settings
- **WHEN** the overview renders articles that contain thumbnail URLs
- **THEN** no article cover images are rendered by default
- **AND** switching between editorial columns, card grid, and list updates the layout immediately while preserving source rubrics, serif headlines, and excerpts

### Requirement: Selecting an article from Home Sky opens the centered reader
Clicking any article in the Home Sky overview SHALL open that exact article in the centered three-pane reading workspace and allow returning to Home Sky in one click.

#### Scenario: Opening an article from Home Sky transitions to centered reader
- **GIVEN** the user is browsing the Home Sky overview
- **WHEN** the user clicks an article card or editorial column item
- **THEN** the centered reader opens displaying that selected article and the user can return to "首页" from the sidebar or reader header
