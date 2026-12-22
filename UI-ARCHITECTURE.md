# UI architecture

## Preview and editor

The preview in `src/components/AegeaPreview/` follows the [Aegea baseline](./PREVIEW-BASELINE.md). It reads the same theme state and CSS variables as the exporter.

The editor shell uses its own appearance setting and controls. Changing a palette, font or layout in the edited theme must leave the controls readable and the panel geometry unchanged. The interface and preview share the selected language through Vue I18n.

## UI stack

The current shell uses `hvab-blocks` 0.4.0 tokens and block styles through `src/ui/hvab.css`. Local Vue wrappers in `src/ui/` keep Selecta's component API and behavior separate from those styles.

- Color, select, range, text and button controls use native elements. The Switch adapter wraps a native checkbox.
- Presets and theme history use native radio inputs inside the local RadioCard adapter over hb-card. Swatches show theme colors while focus and selection use shell styles. The history strip scrolls to the current position and marks the card only while its snapshot matches the edited theme.
- Field/group locks use the local LockToggle adapter over Button, with monochrome SVGs and native toggle-button semantics. Group icons use overlapping locks; partial selection is exposed as aria-pressed="mixed" and a dash in the lock.
- `Reka UI` supplies headless behavior for the action menu, interface-settings popover, confirmation dialog, and feedback tooltip.
- `src/components/App/AppLayers.css` owns shared floating/modal layer values, including portalled Reka content.
- `src/ui/panelLayout.js` and `src/ui/usePanelLayout.js` own the measured panel-width constraints. The saved preferred width stays separate from the effective width allowed by the current workspace.
- App-specific layout and adaptations stay local; the preview does not consume the shell's visual tokens.

## Panel layout

On desktop, the sidebar header and export actions stay fixed while the controls scroll. The preview scrolls independently. The divider adjusts the preferred sidebar width within the limits in `src/ui/panelLayout.js`.

At 43rem and below, the workspace stacks controls and preview at full width;
this breakpoint accounts for the combined minimum pane widths. Narrow fields
keep the label above a shared input/addons row. Export actions stay fixed at
the viewport bottom with safe-area padding, and the page reserves room for
them, including validation messages and the localized installation hint.
Wide content scrolls within the preview surface.

Reset/Random stick to the viewport top after their row reaches it, including
while scrolling the preview. On narrow screens, the controls pane and its scroll
wrapper use `display: contents` so the sticky row is constrained by the whole
workspace. Its opaque shell surface includes top safe-area padding. Floating
menus and the Reset dialog retain their higher layers.

## Styling principles

- Use the existing shell wrappers and semantic tokens. Add headless primitives only for specific interaction needs.
- Scope preview styles to the preview surface. Keep shell styles and theme variables in their respective layers.
