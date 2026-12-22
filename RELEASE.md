# Release Flow

GitHub Pages deploys the current site from `main`. Versioned releases are cut separately from the same branch. Keep pending user-facing changes under `Unreleased` in [CHANGELOG.md](./CHANGELOG.md).

## Daily work

1. Create a short-lived branch from `main`.
2. Make a focused change.
3. Run the relevant local checks.
4. Open a pull request into `main`.
5. Merge into `main` when the diff is reviewed.

CI and Pages run independently on pushes to `main`. Check both workflows for the same commit.

Branch creation, staging, commits, pushes, merges, tags and publication require explicit instructions from the owner.

## Local Checks

CI uses the latest Node.js 22 and `npm ci`. The development tools require
Node.js 22.13+ within the 22.x line or Node.js 24+. Before merging a code change, run:

```bash
npm run lint
npm run lint:styles
npm run format:check
npm test
npm run build
```

CI runs all five commands on pull requests to `main` and pushes to `main`.

For the desktop check, ask the owner to import a theme, lock a field, try Random and return to the imported card. Reload, download JSON and ZIP, then reopen the ZIP. The locked value should survive Random, the restored settings should survive reload and reimport, and the blog URL form should appear only in development.

## Release checklist

1. Confirm the target version and compare `main` with the latest release tag. Use a minor increment for features and a patch increment for fixes.
2. Review the changes in `Unreleased`. Move the included items into a section for the new version with the release date.
3. For changes to the exported theme or preview, check installation in Aegea and compare the result with the preview. Keep the supported version and known limitations in [PREVIEW-BASELINE.md](./PREVIEW-BASELINE.md).
4. Run the local checks above and review the desktop check results. Verify that `dist/index.html` exists and the Pages artifact contains only the built site. Keep the PHP helper and project sources out of the artifact.
5. Commit the approved documentation changes and confirm that `main` is clean.
6. Run `npm version minor` or `npm version patch` for the agreed increment. This updates `package.json` and `package-lock.json`, commits the version and creates the `vX.Y.Z` tag. Verify that both package versions match the tag and that it points to the release commit.
7. Push `main` and the specific release tag to `origin`. Verify the remote commit and tag, then check CI and Pages for that commit.
8. When a GitHub Release is requested, publish it from the verified tag using the corresponding changelog section. Confirm the published version on GitHub.
