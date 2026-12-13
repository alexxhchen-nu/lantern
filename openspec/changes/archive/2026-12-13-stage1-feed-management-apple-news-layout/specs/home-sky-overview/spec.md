# Spec Delta: home-sky-overview

## MODIFIED Requirements

### Requirement: In-app Home Sky overview entry in sidebar and command palette
When the user has active subscriptions, the workspace SHALL provide a top-level Home Sky ("首页") entry in the sidebar and command palette rendering an Apple News–inspired left-aligned editorial masthead (localized date in `tabular-nums`, layout pills, and `0.5px` hairline) plus Lead Story prominence for the first article in editorial/card views.

#### Scenario: Switching to Home Sky renders editorial overview without right queue clutter
- **GIVEN** the user has at least one active subscription in the web reader
- **WHEN** the user selects "首页" in the sidebar or via the command palette
- **THEN** the main canvas switches to the Home Sky overview displaying a calm left-aligned masthead with localized date stamp, layout switchers, Lead Story hero emphasis, and secondary articles without forcing a cramped single-article view
