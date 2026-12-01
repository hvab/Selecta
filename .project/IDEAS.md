# Ideas

Raw ideas and parked future work for Selecta. Keep this file lightweight. When
an idea becomes the next implementation slice, move the concrete checklist to
`.project/PROGRESS.md`.

Nothing here is an audit blocker or an active implementation task. Completed
presets, dark mode, RU/EN localization and localized Aegea links are not backlog.
Do not reintroduce zoom/mobile verification or artificially oversized imports.

## Completed on December 1, 2026

Original requests are kept below. See the [acceptance record](./PROGRESS.md)
for the implemented behavior and browser checks.

- [x] Highlighted-link contrast: the search-result title already contains
      `<mark>` inside a link, while the current warning compares only body text
      with the highlight background. A default palette with highlight color
      `#0066cc` produces no warning despite matching the default link color.
      Consider a targeted hint after a small desktop check; do not add forced
      palette constraints or imply complete WCAG coverage.
- [x] Google Fonts fallback: if relevant during ordinary desktop acceptance,
      check one selected family with its font request unavailable. A fallback
      stack and `display=swap` are already emitted. No full-catalog/network
      campaign or loading redesign is planned.
- [x] Disabled ZIP feedback: metadata errors already appear beside fields, but
      `App.vue` still renders a header paragraph explaining disabled download.
      Assess whether the duplicate paragraph can be removed or replaced by a
      focused explanation without moving header controls. Remove only CSS made
      unused by an actual change; the current `download-error` rules are used.

- [x] Random history: save each generated theme settings snapshot and the current
      history position in the browser's `localStorage`. Add Back and Forward
      controls to restore previous and later results, including after a reload,
      so users can recover a theme they clicked past while trying variants.
      Also let users jump directly to any displayed result using a clickable
      palette thumbnail styled like the existing preset cards. Highlight the
      selected result. Consider a compact strip of about five thumbnails,
      adjusted to the available width, or a menu with the same thumbnails.
- [x] Import a theme from an Aegea blog URL: inspect the page HTML to discover
      theme stylesheet URLs, resolve relative paths, and import supported CSS
      settings. Investigate which metadata can be inferred from public HTML
      or other public resources without access to the PHP source. Account for
      inherited styles, missing data and CORS; do not assume a backend or
      complete theme recovery. This is future work, separate from ZIP import.

## Inbox

- [ ] Theme contract expansion for more Aegea CSS variables.
- [ ] Target Aegea version selection for generation and preview.
- [ ] Deeper preview states and more page types.
- [ ] Bundled Cyrillic open-source fonts.
- [ ] Extend theme-folder import beyond the currently supported metadata and CSS values only when concrete themes require it.
- [ ] Visual diff between generated theme and `plain`.
- [ ] Theme gallery.
- [ ] Advanced mode for manual CSS-variable editing.
- [ ] Generated README for exported themes.
- [ ] GitHub-ready folder export.

## Later

- [ ] Self-hosted font flow for bundled open-source font packs.
- [ ] Logo upload.

## Parked

- [ ] Full Google Fonts catalog with runtime API access.
