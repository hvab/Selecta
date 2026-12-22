import test from 'node:test';
import assert from 'node:assert/strict';
import { strToU8, zipSync } from 'fflate';
import { deserializeThemeFiles } from './importFiles.js';
import { deserializeThemeFolder } from './importFolder.js';
import { initialThemeState } from './model.js';
import { serializeTheme } from './serialize.js';
import { generateThemeZip } from './zip.js';

const php = "<?php return ['display_name' => 'Edited', 'colors' => ['link' => '#112233', 'text' => '#334455']];";
const css = ':root { --linkColor: #abcdef; }';

test('reopens an exported ZIP using the theme folder even after the archive is renamed', async () => {
  const theme = structuredClone(initialThemeState);
  theme.meta.folderName = 'night-sky';
  theme.meta.supportsDarkMode = true;
  theme.darkPalette.link = '#aabbcc';

  const archive = new File([generateThemeZip(theme)], 'renamed.zip');
  assert.deepEqual(await deserializeThemeFiles([archive]), theme);
});

test('folder and loose files apply PHP over JSON and CSS over shared PHP colors', async () => {
  const theme = structuredClone(initialThemeState);
  theme.meta.folderName = 'snapshot';
  theme.palette.hover = '#112244';
  const json = serializeTheme(theme);
  const loose = await deserializeThemeFiles([
    new File([css], 'colors.css'),
    new File([php], 'details.php'),
    new File([json], 'backup.json'),
  ]);
  assert.equal(loose.meta.folderName, 'snapshot');
  assert.equal(loose.meta.displayName, 'Edited');
  assert.equal(loose.palette.hover, '#112244');
  assert.equal(loose.palette.foreground, '#334455');
  assert.equal(loose.palette.link, '#abcdef');

  const folder = await deserializeThemeFolder([
    { webkitRelativePath: 'my-blog/selecta.json', text: async () => json },
    { webkitRelativePath: 'my-blog/theme-info.php', text: async () => php },
    { webkitRelativePath: 'my-blog/styles/main.css', text: async () => css },
  ]);
  assert.deepEqual(folder, { ...loose, meta: { ...loose.meta, folderName: 'my-blog' } });
});

test('imports root ZIP files despite a broken optional snapshot and uses the archive name', async () => {
  const data = zipSync({
    'selecta.json': strToU8('{'),
    'theme-info.php': strToU8(php),
    'styles/main.css': strToU8(css),
  });
  const theme = await deserializeThemeFiles([new File([data], 'my-blog.zip')]);
  assert.equal(theme.meta.folderName, 'my-blog');
  assert.equal(theme.meta.displayName, 'Edited');
  assert.equal(theme.palette.link, '#abcdef');
  assert.equal(theme.palette.hover, initialThemeState.palette.hover);
});

test('rejects a ZIP containing multiple themes', async () => {
  const data = zipSync({ 'one/styles/main.css': strToU8(css), 'two/styles/main.css': strToU8(css) });
  await assert.rejects(deserializeThemeFiles([new File([data], 'themes.zip')]), /one theme/);
});
