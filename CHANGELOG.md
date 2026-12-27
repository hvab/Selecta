# Changelog

Notable changes to Selecta are documented here.

The project follows semantic versioning where practical.

## Unreleased

## 0.10.0 - 2026-12-27

### Added

- Browse up to 50 imported or randomly generated themes with palette thumbnails and back/forward navigation. The editor restores the history and current position after a reload.
- A short confirmation appears after a successful theme import.
- Contrast hints for links and linked search headings on highlighted backgrounds.
- A short RU/EN installation hint below the download buttons, with more bottom clearance on mobile.

### Changed

- When ZIP download is disabled, a link takes you to the first metadata field that needs attention.
- Reset and Random stay visible while scrolling the controls and preview on narrow screens.

### Fixed

- Prevent a child theme from using its parent's folder name. Selecta suggests `plain-child` for a theme named Plain and flags a manually entered `plain` before export.

## 0.9.0 - 2026-10-20

### Added

- A single theme-import button opens ZIP/JSON/CSS/PHP file selection directly and accepts dropped folders or files. Use an optional JSON snapshot as a baseline, then apply supported PHP/CSS settings with priority over that snapshot. Unsupported source content is ignored.
- `selecta.json` inside each exported theme folder for continuing work without a separate JSON download.
- Group lock controls for metadata, fonts, typography, layout and the active palette, including mixed-state feedback.
- Confirmation before resetting the theme and clearing its locks.

### Changed

- Reorganized the editor into a sidebar with interface settings and fixed export actions, plus a theme-mode control inside the preview frame.
- Replaced the preset select with named five-color cards ordered as background, text, headings, link and hover; gave Random a light animated gradient that respects reduced-motion preferences.
- Replaced lock checkboxes with compact open/closed icons, distinct group/mixed states, localized action hints and a reduced-motion-aware crossfade.
- Polished narrow layouts: full-width stacked panes, locks/values beside inputs, and fixed mobile export actions with safe-area clearance.
- Rebuilt the editor shell with local Vue adapters over `hvab-blocks` 0.4.0, keyboard-accessible Reka UI menus/dialogs/popovers, separate floating/modal layers and responsive controls.
- Updated dependencies, including Vue 3.5.44, Reka UI 2.11, Vite 8 and ESLint 10.
- Development tools now require Node.js 22.13+ within the 22.x line or Node.js 24+. Production builds use Vite 8's default browser target (Chrome/Edge 111, Firefox 114 and Safari 16.4).

### Fixed

- Validate supported theme values at JSON, URL, session-storage, and ZIP boundaries: keep the `plain` parent, supported colors/font values, and finite numeric ranges.
- Keep the controls pane within the measured workspace width after resizing and session restore, accounting for the divider.
- Preserve pending session edits on page leave, persist themes opened from shared URLs, and save edits after Reset, including a Reset that does not change the current values. An untouched tab no longer overwrites a newer saved theme.
- Match the default preview font stack to Aegea `11.5` `plain` while preserving inherited fonts in exported themes.
- Ignore superseded file/folder imports and their errors after a newer import, Reset, or theme edit.
- Keep generator controls readable at narrow widths and restore the lint, formatting, and CI checks.

## 0.8.0 - 2026-07-06

### Added

- Localized app name, document title, description, and keywords for English and Russian.
- Dark-mode theme support: separate light/dark palettes, Aegea-compatible dark CSS output, dark preview mode, independent Selecta interface appearance, built-in dark palettes for Aegea dark-capable presets, Random/locks support for both palettes, and JSON/URL round-trips for the dark theme state.

## 0.7.0 - 2026-06-15

### Added

- English/Russian UI language switcher with the selected language saved as an app preference.
- Localized English/Russian preview content for checking Cyrillic typography in Google Fonts.

## 0.6.1 - 2026-06-15

### Fixed

- Unknown Google Font families from imported/shared themes now fall back to Aegea `plain` instead of emitting an unloaded font-family.
- Font picker keeps imported custom system font stacks visible as a current custom option.
- Google Fonts preview stylesheet link now renders in the document head.

## 0.6.0 - 2026-06-11

### Added

- Google Fonts picker mode for typography controls with a curated Cyrillic catalog, Google category groups, and system stack fallback.
- Live preview stylesheet loading for selected Google Fonts only, with repeated families deduplicated.
- Generated theme CSS adds a deduplicated Google Fonts `@import` before `:root`.
- Manual generator and installed Aegea theme verification for the Google Fonts flow.
- Font-family output now adds modern system fallbacks for Google Fonts and system stack suggestions.
- Random theme generation picks main and note typography from the Google Fonts catalog as well as system stack variants, with matching `*FontSource` values.

## 0.5.0 - 2026-06-03

### Added

- Theme serialization module for upcoming URL and JSON sharing.
- URL sharing with `?theme=` links and invalid-link fallback.
- JSON export using the same theme serialization format.
- JSON import with inline invalid-file feedback.

## 0.4.0 - 2026-06-03

### Added

- Session restore in `localStorage`: theme state, field locks, folder-name edits, and controls pane width
- Reset to defaults in the export bar (clears saved session)
- Aegea theme preset selector with 10 presets (Default, Acute, Chancery, Douglas, Fiesta, Gal, Holm, Kolomna, Vox, Vulcano); based on Aegea v4199 / e1d0583
- Presets update palette, typography, and layout; applying a preset clears field locks
- Manual edits after a preset switch the selector to Custom

### Fixed

- Invalid or unsupported saved sessions are silently ignored instead of breaking the app
- Broken `localStorage` access is handled safely (private mode, blocked storage, quota errors)

## 0.3.3 - 2026-06-02

### Fixed

- Preview footer RSS badge and Aegea engine link with lemon icon, aligned with Aegea `plain` markup and styles.

## 0.3.2 - 2026-06-02

### Fixed

- Preview note meta band links (comments) use theme link and hover colors, aligned with Aegea `plain` band-item rules.

## 0.3.1 - 2026-06-02

### Fixed

- Metadata lock checkboxes align inline with text fields in the controls grid.
- Removed redundant random palette build before the contrast retry loop.
- Folder name normalization happens only in `App.vue`, not in `ThemeControls`.
- Contrast warnings no longer duplicate when hover and link use the same color.

## 0.3.0 - 2026-06-02

### Added

- Non-blocking palette contrast warnings under the related color fields (WCAG 3:1 threshold).
- `src/theme/contrast.js` and color luminance helpers in `src/theme/color.js`.
- Contrast-safe Random theme generation.
- Per-field lock checkboxes for Random; Unlock all in the export bar.
- Internal post-MVP planning notes.

### Fixed

- Search-result thumbnail highlight in preview and exported themes now follows the Marked text color via `--markedImageBorderColor`.
- Theme controls accessibility: valid label structure and `id`/`for` on font, typography, and layout fields.

## 0.2.0 - 2026-06-02

### Added

- Aegea demo preview based on English `system/preview/en.php` content.
- Multi-note preview layout: header, main menu, footer, favourite note, search snippet.
- P1 states: sample image with caption, note meta band, simple comment form.
- P2 states: headings, lists, table, search thumbnails, timeline pagination.
- Sample preview assets in `public/preview/`.
- Scoped Aegea `plain` CSS subset for the selected preview states.

### Changed

- Replaced the compact single-note preview mock with the Aegea demo page layout.
- Default input background in generated themes aligned with Aegea `plain` (`#f0f0f0`).
- Preview pane responsive layout inside the generator shell.
- README link to the Aegea website.

### Fixed

- Preview CSS reconciliation with Aegea `plain`: image ratios, meta band icons/underlines, tag colors, search snippet layout.
- Main menu parent/current underline behavior.
- Link hover-out animation and pagination hover colors.
- Comment form controls aligned with Aegea `plain`.

## 0.1.0 - 2026-05-20

### Added

- Initial public version of Selecta:
  - theme metadata editing;
  - color controls for the generated Aegea `plain` child theme;
  - system font controls for the interface and note text;
  - typography controls for note text size, line height, and title scale;
  - layout controls for content width and side margins;
  - live Aegea-like preview based on the generated CSS variables;
  - generated `theme-info.php` and `styles/main.css` output preview;
  - ZIP export with the theme folder, `theme-info.php`, and `styles/main.css`.
