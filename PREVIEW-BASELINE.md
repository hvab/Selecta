# Preview baseline

## Checked Aegea source

- Release target: Aegea `11.5`, build `v4199`
- Commit: `e1d058356e5426bb1878785c6f4ab4e68b6c4995`
- Baseline theme: `system/themes/plain`
- Preview source: `system/preview/en.php` and `system/preview/ru.php`
- Sample assets source: `system/theme/images/sample-*`

## Preview scope

Selecta renders a simplified desktop blog with [the theme settings defined in SPEC](./SPEC.md). The preview uses the inherited `plain` font stack unless a system stack or Google font is selected. The ZIP contains no font files. Line breaks depend on the available fonts and platform.

Aegea 11.5 uses `text-decoration` and `text-decoration-color` for body links. The preview approximates some underlines with a scoped bottom border. It uses its own stylesheet for the demonstrated states and leaves the full `plain` stylesheet to Aegea.

## Dark mode contract

- Aegea dark-mode support is theme metadata plus runtime appearance state: themes declare `supports_dark_mode`, while Aegea applies dark variables only when the blog responds to dark mode.
- Selecta exports light variables as the base `:root` block. When `supportsDarkMode` is enabled, it also exports dark variables under Aegea's real selector path: `@media (prefers-color-scheme: dark) { :root .e2-responds-to-dark-mode { ... } }`.
- Selecta preview may emulate `.e2-responds-to-dark-mode` locally for the dark preview mode, but exported CSS should continue to use the Aegea selector rather than a Selecta-specific class.
- `theme-info.php` `colors` stay tied to the light palette, matching the checked `plain` contract for theme-list preview colors.
- Selecta interface appearance is separate app UI state. It must not affect generated CSS, `theme-info.php`, theme JSON, share URLs, or ZIP contents.
- The `plain`, `acute`, `fiesta` and `gal` presets include dark palettes. The other presets start with dark mode disabled.

## Preview coverage

The English and Russian fixtures in `src/components/AegeaPreview/demoContent.js` follow the Aegea preview sources above. They include additional link and text states for theme tuning.

### Layout and navigation

- real `plain` layout skeleton: `.common`, `.flag`, `.header-content`, `.content`, `.footer`;
- header with blog title, subtitle, and home link;
- main menu with regular, parent, current, and icon states;
- notes with title, lead, body text, regular, visited and forced-hover links, `mark`, `foot` and `loud`;
- footer with author, email, RSS, and engine text.

### Notes and forms

- sample image with caption from `system/theme/images/sample-image.jpg`;
- note meta band with comments, read count, tags, and current tag;
- favourite note;
- simple form with input, textarea, and button.

### Text and search

- `h2`, `h3`, `b`, `i`, and `tt`;
- ordered and unordered lists;
- table;
- `hr`;
- search snippet with highlighted `mark` and thumbnails from `system/theme/images/sample-thumb-*`;
- simple pagination.

Additional page types and interaction states are tracked in [open ideas](./.project/IDEAS.md).

## Maintenance checklist

When preview-related code changes:

1. Compare the checked Aegea release target with the user-available Aegea source.
2. Recheck `system/preview/en.php` and `system/preview/ru.php` for demo content changes.
3. Recheck the `plain` templates and markup used by the preview components.
4. Recheck the `plain` CSS-variable set used by the preview and exported themes.
5. Recheck link underline behavior for the selected Aegea target version.
6. Recheck whether the preview still covers all required states from `SPEC.md`.
7. Update this baseline when the checked Aegea release target or the preview contract changes.
