import assert from 'node:assert/strict';
import test from 'node:test';
import { generateThemeCss } from './css.js';
import { discoverBlogStylesheets, importThemeUrl } from './importUrl.js';
import { initialThemeState } from './model.js';

const page = 'https://example.org/blog/index.html';
const plain = 'system/themes/plain/styles/main.css';
const child = 'user/themes/test-theme/styles/main.css';

function fixture(html, sheets) {
  return (url, kind) => {
    if (kind === 'page') return { url: page, text: html };
    assert.ok(Object.hasOwn(sheets, url), `Unexpected URL: ${url}`);
    return { url, text: sheets[url] };
  };
}

test('defaults bare domains to HTTPS and keeps the path, query and explicit HTTP scheme', async () => {
  const load = fixture(`<link rel="stylesheet" href="${plain}">`, {
    [new URL(plain, page)]: ':root { --linkColor: #123; }',
  });

  for (const [address, expected] of [
    ['example.org', 'https://example.org/'],
    ['example.org/blog/?id=1', 'https://example.org/blog/?id=1'],
    ['http://example.org/blog/', 'http://example.org/blog/'],
  ]) {
    await importThemeUrl(address, (url, kind) => {
      if (kind === 'page') assert.equal(url, expected);
      return load(url, kind);
    });
  }
});

test('discovers the active theme chain in document order using the final page URL and first base', async () => {
  const html = `<base href="./assets/"><base href="https://other.org/">
    <script>const example = '<link rel="stylesheet" href="user/themes/script/styles/main.css">'</script>
    <template><link rel="stylesheet" href="user/themes/template/styles/main.css"></template>
    <link rel="stylesheet" href="library/gallery.css"><link rel="alternate stylesheet" href="user/themes/alt/styles/main.css">
    <link rel="stylesheet" media="print" href="user/themes/print/styles/main.css">
    <LINK REL="stylesheet preload" href="${plain}?v=1&amp;rev=2">
    <link rel="stylesheet" href="${child}?v=3"><body class="blog e2-responds-to-dark-mode">`;
  const parentCss = `@import url("https://fonts.googleapis.com/css2?family=Roboto");
    :root { --headingsColor: #abc; --inputBackgroundColor: #f0f0f0; --foregroundColor: #fff !important; --inputTextColor: #224488; --mainFontFamily: Roboto, sans-serif;
      --noteTextFontSize: 18px; --noteTextLineHeight: 26px; --noteTitleFontSize: 36px; --maxWidth: 40rem;
      --color: #f00; --linkColor: var(--color); }
    @media (prefers-color-scheme: dark) { :root .e2-responds-to-dark-mode { --linkColor: #fff } }`;
  const childCss = `@font-face {font-family: Example;src:url(font.woff)}
    :root { --color: #123; --foregroundColor: #000; --inputTextColor: rgb(40 50 60 / 50%); --maxWidth: 1400px;
      --marginLeft: 5%; --marginRight: 5%; --noteMainFontFamily: inherit; }
    @media (prefers-color-scheme: dark) { :root .e2-responds-to-dark-mode { --linkColor: #abc } } button { color: gray } .e2-note h1, .e2-note h1 a { color: gold !important }`;
  const load = fixture(html, {
    [new URL('assets/' + plain + '?v=1&rev=2', page)]: parentCss,
    [new URL('assets/' + child + '?v=3', page)]: childCss,
  });
  const { themeState, imported, skipped, source } = await importThemeUrl('http://example.org/', load);
  assert.equal(source, page);
  assert.equal(themeState.meta.folderName, 'test-theme');
  assert.equal(themeState.meta.displayName, 'test-theme');
  assert.equal(themeState.meta.supportsDarkMode, true);
  assert.equal(themeState.palette.link, '#112233');
  assert.equal(themeState.palette.foreground, '#ffffff');
  assert.equal(themeState.palette.headings, '#aabbcc');
  assert.equal(themeState.palette.inputText, '#8c9196');
  assert.equal(themeState.darkPalette.link, '#aabbcc');
  assert.equal(themeState.darkPalette.foreground, '#ffffff');
  assert.equal(themeState.typography.mainFontSource, 'google');
  assert.equal(themeState.typography.mainFontFamily, 'Roboto');
  assert.equal(themeState.typography.noteFontSource, 'plain');
  assert.equal(themeState.typography.noteTextSize, '18px');
  assert.equal(themeState.typography.titleScale, 2);
  assert.equal(themeState.typography.noteTextLineHeight, 26 / 18);
  assert.ok(generateThemeCss(themeState).includes(`--noteTextLineHeight: ${26 / 18};`));
  assert.equal(themeState.layout.maxWidth, initialThemeState.layout.maxWidth);
  assert.ok(imported.includes('--linkColor'));
  assert.deepEqual(
    skipped.map((item) => item.value ?? item.kind),
    ['1400px', '5%', '5%', 'otherVariables', 'fontFace', 'rules']
  );
});

test('common plain media rules do not enable dark mode without the Aegea body class', async () => {
  const load = fixture(`<link rel="stylesheet" href="${plain}"><div class="e2-responds-to-dark-mode">`, {
    [new URL(plain, page)]:
      ':root {--foregroundColor: #123} @media (prefers-color-scheme: dark) {:root .e2-responds-to-dark-mode {--foregroundColor: #fff}}',
  });
  const { themeState } = await importThemeUrl(page, load);
  assert.equal(themeState.meta.supportsDarkMode, false);
  assert.doesNotMatch(generateThemeCss(themeState), /prefers-color-scheme/);
});

test('rejects missing sources, unsupported values, malformed CSS and excessive stylesheets', async () => {
  assert.throws(() => discoverBlogStylesheets('<img src="network.jpg">', page), { code: 'noTheme' });
  const link = `<link rel="stylesheet" href="${plain}">`;
  assert.throws(() => discoverBlogStylesheets(link.repeat(9), page), { code: 'limit' });
  for (const [css, code] of [
    [':root { --color: red; }', 'noSettings'],
    ['.e2-note h1 a { color: #cab; --headingsColor: #cab; }', 'noSettings'],
    [':root { --inputTextColor: rgb(255 255 255 / 70%) }', 'noSettings'],
    [':root {', 'cssUnavailable'],
    [':root {--noteTextLineHeight:24px;--noteTitleFontSize:32px}', 'noSettings'],
  ]) {
    await assert.rejects(importThemeUrl(page, fixture(link, { [new URL(plain, page)]: css })), { code });
  }
  for (const url of [
    'javascript:void(0)',
    'ftp://example.org/',
    '127.0.0.1',
    'blog.local',
    'https://127.0.0.1/',
    'https://user@example.org/',
    'https://example.org:8123/',
  ]) {
    await assert.rejects(
      importThemeUrl(url, () => assert.fail('unexpected network access')),
      { code: 'invalidUrl' }
    );
  }
});

test('keeps inherited references bound to the declarations on their original element', async () => {
  const load = fixture(`<link rel="stylesheet" href="${plain}"><body class="e2-responds-to-dark-mode">`, {
    [new URL(plain, page)]:
      ':root {--primary:#123;--inherited:var(--primary);--linkColor:var(--inherited)} @media (prefers-color-scheme: dark) { :root .e2-responds-to-dark-mode { --primary:#fff; --tagColor:var(--inherited); --inputTextColor: transparent; }}',
  });
  const { themeState } = await importThemeUrl(page, load);
  assert.equal(themeState.darkPalette.tag, '#112233');
  assert.equal(themeState.darkPalette.inputText, initialThemeState.darkPalette.inputText);
});

test('reports independent source variables replaced by derived values even without selector rules', async () => {
  const load = fixture(`<link rel="stylesheet" href="${child}">`, {
    [new URL(child, page)]:
      ':root {--noteTextFontSize:18px;--noteTitleFontSize:36px;--noteTitleLineHeight:40px;--markedTextBackground:#123;--markedImageBorderColor:#975;--logoSize:2em}',
  });
  const { skipped } = await importThemeUrl(page, load);
  assert.deepEqual(skipped, [
    { kind: 'derived', variable: '--noteTitleLineHeight', value: '40px', generated: '42px' },
    { kind: 'derived', variable: '--markedImageBorderColor', value: '#975', generated: '#112233' },
    { kind: 'otherVariables' },
  ]);
});

test('rejects a successful HTML fallback response in place of a stylesheet', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url) => {
    const response = new Response(`<link rel="stylesheet" href="${plain}">`, {
      headers: { 'Content-Type': 'text/html; charset=UTF-8' },
    });
    Object.defineProperty(response, 'url', { value: url });
    return response;
  });
  await assert.rejects(importThemeUrl(page), { code: 'cssUnavailable' });
});
