# Agent instructions

## Communication

- Reply in Russian.
- Be concise and practical.
- If the task is unclear or risky, ask one clarifying question.
- Otherwise proceed with explicit assumptions.
- After each completed iteration, summarize what changed, how to check it, known limits, and the next small step.

## Source of truth

- `README.md` covers usage and local setup. `SPEC.md` defines the current product scope and theme contract.
- `UI-ARCHITECTURE.md` describes the editor and preview layers. `PREVIEW-BASELINE.md` pins the Aegea version and preview coverage.
- `RELEASE.md` describes checks and publishing. Keep user-facing changes in `CHANGELOG.md` and implementation history in Git.
- `.project/IDEAS.md` holds open ideas only. `.project/PROGRESS.md` exists only while a plan is active.
- The Aegea repository is the external source of truth for how themes work and for the real markup/CSS-variable contract used by preview.
- If `AGENTS.local.md` exists, read it for machine-local paths to the Aegea checkout and related local-only context.
- Keep machine-local paths in `AGENTS.local.md`; do not copy them into tracked project documents.
- If preview structure, theme inheritance, or CSS variables are in question, inspect current Aegea code instead of guessing.

## Project decisions

- Use Vite, Vue, and plain JavaScript.
- Do not use TypeScript.
- Keep the public app static. Blog URL import is available only in Vite development, with an optional loopback PHP helper in `local/import.php`.
- Generate only child themes based on `plain`.
- Export a ZIP archive with the theme folder inside it.
- Support inherited `plain` fonts, system fonts, and the curated Cyrillic Google Fonts catalog through the CSS API; do not bundle font files.
- User-facing app UI supports English and Russian.
- Preserve presets, Random with field/group locks, contrast warnings, light/dark palettes, JSON import/export, share links and local session restore.
- Keep the last 50 random and imported themes in local history. Opening a share link preserves history without adding an entry.
- Keep generator-shell appearance independent from the edited theme. Exclude UI state, history and locks from theme JSON, share URLs and ZIP output.
- Keep folder/ZIP/CSS/PHP import limited to the supported settings and JSON snapshot defined in `SPEC.md`; do not add arbitrary code execution or source-file preservation.
- Do not add features outside `SPEC.md` without a new scoped iteration.
- Desktop is the primary usage scenario. Keep the interface and preview visually intact on narrow screens; do not schedule further zoom or mobile verification under the agreed scope.

## Local commands

- Use `npm start` for local development when requested. See `README.md` for the optional PHP helper.
- Use `npm run lint`, `npm run lint:styles`, and `npm run format:check` for code-quality checks.
- Use `node --test <file>` for targeted checks. Run `npm test` and `npm run build` only when requested or required by the release workflow.

## Preview rules

- Preview should stay as close as practical to real Aegea markup and the real CSS-variable contract.
- Keep track of which Aegea version the preview is based on.
- When preview-related code changes, check whether current Aegea changed:
  - the relevant markup;
  - the `plain` CSS-variable set;
  - the states that need to be represented in preview.
- Do not silently let preview become a generic mockup detached from Aegea.

## UI rules

- Build a working tool, not a landing page.
- Follow `UI-ARCHITECTURE.md` for the separation between the preview layer and the generator shell.
- Keep preview styles tied to Aegea `plain`; keep generator-shell styles separate and stable while the edited theme changes.
- Use local Vue adapters over the pinned `hvab-blocks` CSS blocks for generator-shell controls. Keep preview styles separate from these blocks and tokens.
- Prefer native control semantics. Use the existing `reka-ui` headless primitives for menus, dialogs, and tooltips; keep their visible styling in `hvab-blocks`.
- Keep controls understandable and aligned with the data type:
  - color inputs for colors;
  - grouped selects for inherited, system, and curated Google fonts;
  - sliders or steppers for numeric values.
- Keep the interface calm, compact, and task-focused.
- Do not add decorative marketing-style layout.

## Implementation workflow

- Read `.project/PROGRESS.md` if present. For a new feature, write the plan there before changing code. Routine fixes do not require a plan file.
- Use ordered checkboxes with affected files and verification steps. After each step, replace the current summary with the outcome, checks, limits and next step.
- On completion, update the relevant permanent documents and remove the finished plan. Keep unrelated active work intact. Do not archive finished plans, prompts, audit reports or work logs.
- Before each implementation step, check the current state against `SPEC.md`.
- Implement only the next small stage.
- Keep diffs scoped to the prompt.
- Do not reformat unrelated code.
- Keep theme state, derived values, file generation, preview, and UI separated by responsibility.
- Prefer real verification against a local Aegea install when the exported theme contract changes.

## Tests and verification

- Keep the existing focused checks for:
  - theme state derivation;
  - CSS generation;
  - `theme-info.php` generation;
  - validation;
  - ZIP structure.
- Add tests only when explicitly requested.
- Leave visual verification to the owner. Do not start applications, control browsers or run browser automation unless explicitly requested.
- For preview and install flow changes, give the owner a short manual checklist with expected results in a real local Aegea instance.

## Git workflow

- Do not stage, commit, switch branches, or push unless explicitly requested.
- Commit only files related to the current iteration when the user asks for a commit.
- Do not rewrite history or run destructive git commands unless explicitly requested.
- For release steps, follow `RELEASE.md`.
