import { Parser } from 'htmlparser2';
import { applyBlogStylesheets } from './importCss.js';
import { suggestFolderName } from './metadata.js';
import { initialThemeState } from './model.js';
import { isValidThemeState, validateMetadata } from './validation.js';

const stylesheetPath = /\/(?:user|system)\/themes\/([^/]+)\/styles\/(?:[^/]+\/)*[^/]+\.css$/i;
const bareDomain = /^[^./:?#@\\\s]+(?:\.[^./:?#@\\\s]+)+\.?(?::\d+)?(?=[/?#]|$)/;
const maxBytes = 2 * 1024 * 1024;
const maxStylesheets = 8;

function importError(code) {
  return Object.assign(new Error(code), { code });
}

function parseUrl(value, base) {
  try {
    return new URL(value, base);
  } catch {
    return null;
  }
}

function publicUrl(value) {
  const url = parseUrl(value);
  if (
    !url ||
    !['http:', 'https:'].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.port ||
    !url.hostname.includes('.') ||
    /(?:^|\.)(?:localhost|local|internal)\.?$|^\d+\.\d+\.\d+\.\d+\.?$/i.test(url.hostname)
  ) {
    throw importError('invalidUrl');
  }
  url.hash = '';
  return url;
}

export function discoverBlogStylesheets(html, pageUrl) {
  const links = [];
  let firstBase;
  let supportsDarkMode = false;
  let inertDepth = 0;
  const inert = ['template', 'noscript', 'iframe', 'textarea', 'title', 'xmp', 'noembed', 'noframes', 'svg', 'math'];

  new Parser({
    onopentag(name, attrs) {
      if (inert.includes(name)) inertDepth++;
      if (inertDepth) return;
      if (name === 'base' && firstBase === undefined && Object.hasOwn(attrs, 'href')) firstBase = attrs.href;
      if (name === 'body') supportsDarkMode = (attrs.class ?? '').split(/\s+/).includes('e2-responds-to-dark-mode');
      if (name === 'link' && attrs.href && !Object.hasOwn(attrs, 'disabled')) {
        const rel = (attrs.rel ?? '').toLowerCase().split(/\s+/);
        if (
          rel.includes('stylesheet') &&
          !rel.includes('alternate') &&
          /^(?:|all|screen)$/i.test((attrs.media ?? '').trim())
        ) {
          links.push(attrs.href);
        }
      }
    },
    onclosetag(name) {
      if (inert.includes(name)) inertDepth--;
    },
  }).end(html);
  const base = parseUrl(firstBase ?? '', pageUrl) ?? pageUrl;
  const stylesheets = [];
  for (const link of links) {
    const url = parseUrl(link, base);
    const match = url && stylesheetPath.exec(url.pathname);
    if (!match) continue;
    stylesheets.push({ url: publicUrl(url.href).href, themeName: match[1] });
    if (stylesheets.length > maxStylesheets) throw importError('limit');
  }
  if (!stylesheets.length) throw importError('noTheme');
  return { stylesheets, supportsDarkMode };
}

async function readText(response) {
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let size = 0;
  let text = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) return text + decoder.decode();
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel();
      throw importError('limit');
    }
    text += decoder.decode(value, { stream: true });
  }
}

function isLocalEditor() {
  return ['localhost', '127.0.0.1', '[::1]'].includes(globalThis.location?.hostname);
}

async function readWithHelper(url, kind, signal) {
  if (!isLocalEditor()) {
    throw importError('helperUnavailable');
  }
  let data;
  try {
    const response = await fetch(`${import.meta.env.BASE_URL}local/import.php`, {
      method: 'POST',
      mode: 'same-origin',
      credentials: 'omit',
      redirect: 'error',
      headers: { 'Content-Type': 'application/json', 'X-Selecta-Import': '1' },
      body: JSON.stringify({ url, kind }),
      signal,
    });
    data = await response.json();
  } catch {
    throw importError('helperUnavailable');
  }
  if (['invalidUrl', 'hostDenied', 'limit', 'cssUnavailable', 'pageUnavailable'].includes(data?.error)) {
    throw importError(data.error);
  }
  if (typeof data?.text !== 'string' || typeof data?.url !== 'string') throw importError('helperUnavailable');
  return { url: publicUrl(data.url).href, text: data.text };
}

async function readInBrowser(url, kind, signal) {
  let response;
  try {
    response = await fetch(url, {
      credentials: 'omit',
      mode: 'cors',
      redirect: 'manual',
      referrerPolicy: 'no-referrer',
      signal,
    });
  } catch {
    signal.throwIfAborted();
    return null;
  }
  if (response.type === 'opaqueredirect') {
    if (kind === 'page' && !isLocalEditor()) throw importError('redirectUrl');
    return null;
  }
  const errorCode = kind === 'page' ? 'pageUnavailable' : 'cssUnavailable';
  const type = (response.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
  const allowedTypes = kind === 'page' ? ['text/html', 'application/xhtml+xml'] : ['text/css'];
  if (!response.ok || !response.body || !allowedTypes.includes(type)) throw importError(errorCode);
  const finalUrl = publicUrl(response.url).href;
  try {
    return { url: finalUrl, text: await readText(response) };
  } catch (error) {
    if (error.code === 'limit') throw error;
    throw importError(errorCode);
  }
}

async function readWithTimeout(read, url, kind, signal, timeout) {
  signal?.throwIfAborted();
  const controller = new AbortController();
  const abort = () => controller.abort(signal.reason);
  signal?.addEventListener('abort', abort);
  const timer = setTimeout(() => controller.abort(importError('limit')), timeout);
  try {
    return await read(url, kind, controller.signal);
  } catch (error) {
    controller.signal.throwIfAborted();
    throw error;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abort);
  }
}

async function loadResource(url, kind, signal) {
  const resource = await readWithTimeout(readInBrowser, url, kind, signal, 10000);
  return resource ?? readWithTimeout(readWithHelper, url, kind, signal, 20000);
}

export async function importThemeUrl(address, load = loadResource, signal) {
  const url = publicUrl(bareDomain.test(address) ? `https://${address}` : address);
  const page = await load(url.href, 'page', signal);
  const source = publicUrl(page.url).href;
  const { stylesheets, supportsDarkMode } = discoverBlogStylesheets(page.text, source);
  const css = [];
  // The single-worker PHP server must finish each request before the next one's timeout starts.
  for (const { url } of stylesheets) {
    css.push((await load(url, 'css', signal)).text);
  }
  const themeState = structuredClone(initialThemeState);
  const name = stylesheets.at(-1).themeName;
  themeState.meta.folderName = suggestFolderName(name) || initialThemeState.meta.folderName;
  themeState.meta.displayName = name;
  themeState.meta.supportsDarkMode = supportsDarkMode;

  let report;
  try {
    report = applyBlogStylesheets(themeState, css);
  } catch {
    throw importError('cssUnavailable');
  }
  if (
    !report.imported.length ||
    !isValidThemeState(themeState) ||
    Object.keys(validateMetadata(themeState.meta)).length
  ) {
    throw importError('noSettings');
  }
  return { themeState, source, ...report };
}
