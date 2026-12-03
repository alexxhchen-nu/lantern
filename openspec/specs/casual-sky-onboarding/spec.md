# casual-sky-onboarding Specification

## Purpose

TBD - created by archiving change stage1-web-reader-ui. Update Purpose after archive.

## Requirements

### Requirement: Zero-jargon dual-entry welcome gallery
When the user has no subscriptions yet, the application SHALL display a calm welcome gallery featuring the original three-lantern xuan-paper illustration and plain-language copy ("先点亮几盏你喜欢的灯") that reaches real reading content within 1 to 2 clicks via either curated starter packs or OPML/URL import.

#### Scenario: Casual reader lights a curated starter pack in one click
- **GIVEN** a first-time user opens Lantern with zero subscriptions
- **WHEN** the user clicks a curated starter pack on the welcome gallery
- **THEN** the starter pack feeds and sample articles are loaded immediately and the view transitions cleanly into the three-pane reading workspace

#### Scenario: Experienced RSS reader imports OPML or pastes a feed URL
- **GIVEN** a user opens Lantern on the welcome gallery
- **WHEN** the user selects the OPML or feed URL import entry and submits a valid OPML file or `rsshub://` / HTTP feed URL
- **THEN** the imported subscriptions are added and the reader workspace opens with those feeds

### Requirement: Serene inbox-zero empty state
When all articles in the active view are read or no items match the filter, the reader SHALL display the solitary xuan-paper lantern illustration with calm non-guilt copy (such as "天空清朗，歇一会儿") and at most one gentle breathing animation that stops when `prefers-reduced-motion` is enabled.

#### Scenario: Completing all unread articles shows serene empty state
- **GIVEN** the user is in the unread view with one remaining unread article
- **WHEN** the user marks that last article as read
- **THEN** the empty state renders the solitary lantern illustration with calm copy instead of a cold "no data" error message
