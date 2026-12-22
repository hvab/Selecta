# Selecta

[Open Selecta](https://hvab.github.io/Selecta/) to design a child theme for the [Aegea](https://blogengine.ru) blog engine. Choose a preset or try **Random**, adjust the settings and check the live preview.

Choose **Download theme ZIP**, unpack the archive and place the theme folder in `/user/themes/`. Select the theme in your blog settings. The folder name must differ from the parent name `plain`.

## Preview

![Selecta preview](./docs/selecta-preview.gif)

## Features

The editor runs in your browser on GitHub Pages. Importing directly from a blog URL requires [local development](#import-from-a-blog-url-in-local-development).

- Aegea `plain` child themes with editable metadata, light/dark palettes, typography, and layout;
- live English/Russian preview based on Aegea `11.5`, build `v4199`;
- Aegea presets, Random with field and group locks, and contrast hints;
- inherited fonts, system font stacks, and a curated Google Fonts catalog;
- independent interface settings and a narrow layout with fixed export actions;
- local session restore, theme JSON import/export, folder/ZIP/CSS/PHP import, and share links;
- ZIP export containing the theme folder, `theme-info.php`, `styles/main.css`, and `selecta.json`.

Google Fonts require network access. Selecta uses the fallback font stack if the selected font is unavailable.

## Theme history and sharing

**Theme history** keeps up to 50 random and imported themes in this browser. Use the arrows or select a palette to restore a theme. Choosing **Random** after going back replaces the later results. Importing a theme adds it to the end. Confirming **Reset to defaults** clears the history and locks.

Choose **Copy link** to share the current settings or **Download JSON** to save them separately. A shared link opens the theme without adding a history entry. Your history, locks and editor preferences stay out of the link, JSON and ZIP.

## Continuing work on a theme

Click **Import theme** to open the file picker directly, or drop a theme folder
or files onto the button. The picker and dropped files accept one ZIP, one JSON,
or a CSS and/or PHP file with an optional JSON snapshot.
Drop one theme folder at a time, without other files alongside it.
CSS and PHP can be selected together; multiple files of the same type and ZIPs
mixed with other files are rejected. ZIPs may contain one theme folder or
the theme files directly at the archive root. For folders and ZIPs, Selecta reads
`selecta.json` when available, then applies supported settings from
`theme-info.php` and `styles/main.css`. Edits to those theme files take priority
over the JSON snapshot; CSS takes priority for shared colors. A missing or
invalid JSON snapshot does not prevent importing supported PHP/CSS settings.

Individual CSS and PHP files can have any name and follow the same precedence.
Selecta takes the folder name from the JSON snapshot or uses the default.
Folders, archives and CSS/PHP selections must provide at least one recognized
PHP or CSS setting. Dark CSS alone does not enable dark mode. That setting
comes from PHP or the snapshot and can be changed in the editor.

Only settings supported by Selecta are imported. Other files, templates and
CSS rules are ignored and are not included in the next export. The result is
always a new child theme based on `plain`. Selecta treats imported files as data.
It never executes imported PHP or loads imported stylesheets into the page.
See [the import contract](./SPEC.md#111-импорт-папки-темы-и-zip)
for the supported subset.

### Import from a blog URL in local development

Run Selecta locally with `npm start` to use this feature.
Open **Import from a blog URL**, enter the public HTTP or HTTPS address, and choose
**Import settings**. You can enter a domain such as `example.org` or `example.org/blog/` to use HTTPS.
Selecta reads the Aegea theme stylesheets in page order.
After the green confirmation, the imported theme is available in **Theme history**. Choose its card to return to it after trying Random.
You can edit the result, including the suggested theme and folder names, and download the ZIP.

Sites that permit cross-origin reads work directly in the browser.
For sites that restrict cross-origin reads or use redirects, run these commands from the repository root in two terminals.
The PHP command below uses Homebrew PHP 8.3 with curl:

```sh
npm start -- --host 127.0.0.1 --port 5184 --strictPort
```

```sh
"$(brew --prefix php@8.3)/bin/php" -S 127.0.0.1:8787 -t local
```

Open [local Selecta](http://127.0.0.1:5184/Selecta/). The helper reads public blog pages
and theme stylesheets across domains, including redirects. Vite forwards
the editor's same-origin import requests to the loopback PHP process.

## Project documentation

- [`SPEC.md`](./SPEC.md): current product scope and theme contract.
- [`.project/IDEAS.md`](./.project/IDEAS.md): open ideas for future work.
- [`PREVIEW-BASELINE.md`](./PREVIEW-BASELINE.md): Aegea target, preview coverage, and acceptance limits.
- [`UI-ARCHITECTURE.md`](./UI-ARCHITECTURE.md): preview and editor responsibilities.
- [`RELEASE.md`](./RELEASE.md): checks and release workflow.

## Development

Use Node.js 24 LTS (or Node.js 22.13+ within the 22.x line).

```bash
npm install
npm start
```

After startup, the project will be available at the local URL printed by Vite,
usually `http://localhost:5173/Selecta/`.

Build:

```bash
npm run build
```

Preview production build locally:

```bash
npm run preview
```

## Releases

See the [latest release](https://github.com/hvab/Selecta/releases/latest) and [changelog](./CHANGELOG.md). GitHub Pages deploys from `main` and can include changes listed under `Unreleased`. See [RELEASE.md](./RELEASE.md) for checks and publication steps.

## License

MIT
