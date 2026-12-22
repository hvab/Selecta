import postcss from 'postcss';
import { parseHexColor } from './color.js';
import { THEME_VALUE_CONSTRAINTS } from './constraints.js';
import { getThemeCssVariables } from './css.js';
import { FONT_SOURCE_GOOGLE, FONT_SOURCE_PLAIN, FONT_SOURCE_SYSTEM, normalizeFontFamily } from './fonts.js';
import { googleFontsCatalog } from './googleFontsCatalog.js';
import { scalePixelSize } from './typography.js';

const paletteVariables = {
  '--backgroundColor': 'background',
  '--foregroundColor': 'foreground',
  '--headingsColor': 'headings',
  '--linkColor': 'link',
  '--linkColorVisited': 'linkVisited',
  '--hoverColor': 'hover',
  '--tagColor': 'tag',
  '--engineTextColor': 'engineText',
  '--adminColor': 'admin',
  '--activeColor': 'active',
  '--markedTextBackground': 'markedTextBackground',
  '--inputBackgroundColor': 'inputBackground',
  '--inputTextColor': 'inputText',
};

const inputBackdropFields = { inputBackground: 'background', inputText: 'inputBackground' };

const knownVariables = new Set([
  ...Object.keys(paletteVariables),
  '--backgroundTransparentColor',
  '--thinRuleColor',
  '--headingsUnderlineColor',
  '--boldColor',
  '--boldUnderlineColor',
  '--linkUnderlineColor',
  '--linkUnderlineColorVisited',
  '--hoverUnderlineColor',
  '--tagUnderlineColor',
  '--engineTextUnderlineColor',
  '--adminUnderlineColor',
  '--markedImageBorderColor',
  '--mainFontFamily',
  '--noteMainFontFamily',
  '--noteTitleFontSize',
  '--noteTitleLineHeight',
  '--noteTextFontSize',
  '--noteTextLineHeight',
  '--maxWidth',
  '--marginLeft',
  '--marginRight',
]);

const namedColors = {
  black: '#000000',
  silver: '#c0c0c0',
  gray: '#808080',
  grey: '#808080',
  white: '#ffffff',
  maroon: '#800000',
  red: '#ff0000',
  purple: '#800080',
  fuchsia: '#ff00ff',
  green: '#008000',
  lime: '#00ff00',
  olive: '#808000',
  yellow: '#ffff00',
  navy: '#000080',
  blue: '#0000ff',
  teal: '#008080',
  aqua: '#00ffff',
  rebeccapurple: '#663399',
};

function parseNumber(value) {
  return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(value) ? Number(value) : null;
}

function parseColorChannel(value) {
  const channel = parseNumber(value.endsWith('%') ? value.slice(0, -1) : value);

  return channel !== null && channel >= 0 && channel <= (value.endsWith('%') ? 100 : 255)
    ? Math.round(value.endsWith('%') ? (channel * 255) / 100 : channel)
    : null;
}

function blendChannels(channels, alpha, backdrop) {
  if (alpha < 0 || alpha > 1 || (alpha < 1 && !backdrop)) return null;
  if (alpha < 1) {
    const { r, g, b } = parseHexColor(backdrop);
    const background = [r, g, b];
    channels = channels.map((channel, i) => Math.round(channel * alpha + background[i] * (1 - alpha)));
  }
  return `#${channels.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`;
}

export function parseThemeColor(value, backdrop) {
  if (typeof value !== 'string') {
    return null;
  }

  const color = value.trim().toLowerCase();

  if (Object.hasOwn(namedColors, color)) {
    return namedColors[color];
  }

  if (/^#[\da-f]{3}$/.test(color)) {
    return `#${[...color.slice(1)].map((channel) => channel.repeat(2)).join('')}`;
  }

  if (/^#[\da-f]{6}$/.test(color)) {
    return color;
  }

  if (backdrop && color === 'transparent') return backdrop;
  if (/^#(?:[\da-f]{4}|[\da-f]{8})$/.test(color)) {
    const hex = color.length === 5 ? [...color.slice(1)].map((digit) => digit + digit).join('') : color.slice(1);
    const [r, g, b, a] = hex.match(/../g).map((pair) => Number.parseInt(pair, 16));
    return blendChannels([r, g, b], a / 255, backdrop);
  }

  const rgb = /^rgba?\(([^()]*)\)$/.exec(color);

  if (!rgb) {
    return null;
  }

  const commaSyntax = rgb[1].includes(',');
  const parts = commaSyntax ? rgb[1].split(',').map((part) => part.trim()) : rgb[1].split('/');
  const channels = commaSyntax ? parts.slice(0, 3) : parts[0].trim().split(/\s+/);
  const alpha = commaSyntax ? parts[3] : parts[1]?.trim();

  if (
    (commaSyntax ? parts.length < 3 || parts.length > 4 : parts.length > 2) ||
    channels.length !== 3 ||
    (commaSyntax &&
      channels.some((channel) => channel.endsWith('%')) &&
      !channels.every((channel) => channel.endsWith('%')))
  ) {
    return null;
  }

  const parsedChannels = channels.map(parseColorChannel);

  if (parsedChannels.includes(null)) return null;
  if (alpha === undefined) return blendChannels(parsedChannels, 1, backdrop);
  const percent = alpha.endsWith('%');
  const opacity = parseNumber(percent ? alpha.slice(0, -1) : alpha);
  return opacity === null ? null : blendChannels(parsedChannels, percent ? opacity / 100 : opacity, backdrop);
}

function collectDeclarations(rule, declarations, includeCustomProperties) {
  for (const node of rule.nodes) {
    if (
      node.type === 'decl' &&
      (includeCustomProperties ? node.prop.startsWith('--') : knownVariables.has(node.prop)) &&
      (!declarations.has(node.prop) || node.important || !declarations.get(node.prop).important)
    ) {
      declarations.set(node.prop, { value: node.value.trim(), important: Boolean(node.important) });
    }
  }
}

function resolveVariable(name, declarations, fallbackDeclarations = null) {
  const seen = new Set();

  while (!seen.has(name)) {
    if (!declarations.has(name)) {
      if (!fallbackDeclarations) return null;
      declarations = fallbackDeclarations;
      fallbackDeclarations = null;
      seen.clear();
      continue;
    }

    seen.add(name);
    const value = declarations.get(name).value;
    const reference = /^var\(\s*(--[\w\u0080-\u{10ffff}-]+)\s*\)$/iu.exec(value);
    if (!reference) return value;
    name = reference[1];
  }

  return null;
}

function getImportedGoogleFamilies(root) {
  const families = new Set();

  for (const node of root.nodes) {
    if (node.type === 'comment' || (node.type === 'atrule' && node.name.toLowerCase() === 'charset')) {
      continue;
    }

    if (node.type !== 'atrule' || node.name.toLowerCase() !== 'import') {
      break;
    }

    const importedUrl = /^(?:url\(\s*(?:"([^"\n]+)"|'([^'\n]+)'|([^\s"'()]+))\s*\)|"([^"\n]+)"|'([^'\n]+)')$/i.exec(
      node.params.trim()
    );

    if (!importedUrl) {
      continue;
    }

    try {
      const url = new URL(importedUrl.slice(1).find(Boolean));

      if (url.origin === 'https://fonts.googleapis.com' && url.pathname === '/css2' && !url.username && !url.password) {
        for (const family of url.searchParams.getAll('family')) {
          families.add(family.split(':')[0].trim().toLowerCase());
        }
      }
    } catch {
      // Imported URLs are inspected as text and never loaded.
    }
  }

  return families;
}

function applyFont(typography, prefix, variableName, declarations, importedFamilies, urlImport) {
  if (!declarations.has(variableName)) {
    typography[`${prefix}FontSource`] = FONT_SOURCE_PLAIN;
    typography[`${prefix}FontFamily`] = '';
    return false;
  }

  const value = resolveVariable(variableName, declarations);

  if (value === null) {
    return false;
  }

  if (/^(inherit|initial|unset|revert|revert-layer)$/i.test(value)) {
    typography[`${prefix}FontSource`] = FONT_SOURCE_PLAIN;
    typography[`${prefix}FontFamily`] = '';
    return true;
  }

  const family = normalizeFontFamily(urlImport ? value.replace(/[\t\n\r\f]+/g, ' ') : value, '');

  if (!family) {
    return false;
  }

  const firstFamily = family
    .split(',')[0]
    .trim()
    .replace(/^["']|["']$/g, '')
    .toLowerCase();
  const googleFont = googleFontsCatalog.find((font) => font.family.toLowerCase() === firstFamily);

  if (googleFont && importedFamilies.has(firstFamily)) {
    typography[`${prefix}FontSource`] = FONT_SOURCE_GOOGLE;
    typography[`${prefix}FontFamily`] = googleFont.family;
  } else {
    typography[`${prefix}FontSource`] = FONT_SOURCE_SYSTEM;
    typography[`${prefix}FontFamily`] = family;
  }

  return true;
}

function parseConstrainedValue(value, constraint) {
  if (value === null) {
    return null;
  }

  const length = constraint.unit ? /^(\+?(?:\d+(?:\.\d*)?|\.\d+))(px|rem)$/i.exec(value) : null;
  const number = constraint.unit
    ? length && length[2].toLowerCase() === constraint.unit
      ? Number(length[1])
      : null
    : parseNumber(value);

  return number !== null && number >= constraint.min && number <= constraint.max
    ? constraint.unit
      ? `${number}${constraint.unit}`
      : number
    : null;
}

function applyPalette(palette, declarations, fallbackDeclarations, report, prefix, urlImport) {
  const resolvedColors = {};
  for (const [variable, field] of Object.entries(paletteVariables)) {
    // Fields are composited in paint order: page, input background, then input text.
    const backdrop = urlImport ? resolvedColors[inputBackdropFields[field]] : undefined;
    if (!declarations.has(variable) && !(urlImport && fallbackDeclarations?.has(variable))) continue;
    const color = parseThemeColor(resolveVariable(variable, declarations, fallbackDeclarations), backdrop);

    if (color !== null) {
      resolvedColors[field] = color;
      palette[field] = color;
    }
    report(variable, declarations, color !== null, prefix);
  }
}

// False means no supported value was found. Successfully parsed CSS still
// clears absent font overrides so JSON cannot restore a deleted override.
export function applyThemeCss(themeState, source) {
  if (typeof source !== 'string') {
    return false;
  }

  let root;

  try {
    root = postcss.parse(source);
  } catch {
    return false;
  }

  return applyStylesheets(themeState, [root], false).imported.length > 0;
}

function collectStylesheet(root, lightDeclarations, darkDeclarations, urlImport) {
  let hasOtherRules = false;
  for (const node of root.nodes) {
    if (node.type === 'rule' && node.selector.trim() === ':root') {
      collectDeclarations(node, lightDeclarations, urlImport);
    } else if (
      node.type === 'atrule' &&
      node.name.toLowerCase() === 'media' &&
      /^\(\s*prefers-color-scheme\s*:\s*dark\s*\)$/i.test(node.params.trim())
    ) {
      for (const rule of node.nodes ?? []) {
        if (rule.type === 'rule' && /^:root\s+\.e2-responds-to-dark-mode$/.test(rule.selector.trim())) {
          collectDeclarations(rule, darkDeclarations, urlImport);
        }
      }
    } else if (node.type === 'rule' || (node.type === 'atrule' && node.nodes && node.name !== 'font-face')) {
      hasOtherRules = true;
    }
  }
  return hasOtherRules;
}

function reportUnmappedVariables(themeState, declarations, imported, skipped) {
  let generated;
  const handled = new Set([...imported, ...skipped.map((item) => item.variable)]);
  for (const variable of ['--noteTitleLineHeight', '--markedImageBorderColor']) {
    if (!declarations.has(variable)) continue;
    generated ??= getThemeCssVariables(themeState);
    handled.add(variable);
    const value = resolveVariable(variable, declarations) ?? declarations.get(variable).value;
    if ((parseThemeColor(value) ?? value) !== generated[variable]) {
      skipped.push({ kind: 'derived', variable, value: value.slice(0, 100), generated: generated[variable] });
    }
  }
  if ([...declarations.keys()].some((variable) => !handled.has(variable))) {
    skipped.push({ kind: 'otherVariables' });
  }
}

function applyStylesheets(themeState, roots, urlImport) {
  const lightDeclarations = new Map();
  const darkDeclarations = new Map();
  const importedFamilies = new Set();
  const imported = [];
  const skipped = [];
  let otherRules = false;
  let fontFace = false;

  for (const root of roots) {
    otherRules = collectStylesheet(root, lightDeclarations, darkDeclarations, urlImport) || otherRules;
    for (const family of getImportedGoogleFamilies(root)) importedFamilies.add(family);
    if (urlImport) {
      fontFace ||= root.nodes.some((node) => node.type === 'atrule' && node.name.toLowerCase() === 'font-face');
    }
  }

  function report(variable, declarations, success, prefix = '') {
    if (!declarations.has(variable)) return;
    if (success) {
      imported.push(prefix + variable);
    } else if (urlImport) {
      skipped.push({
        kind: 'value',
        variable: prefix + variable,
        value: (resolveVariable(variable, declarations) ?? declarations.get(variable).value).slice(0, 100),
      });
    }
  }

  applyPalette(themeState.palette, lightDeclarations, null, report, '', urlImport);
  if (!urlImport || themeState.meta.supportsDarkMode) {
    applyPalette(themeState.darkPalette, darkDeclarations, lightDeclarations, report, 'dark ', urlImport);
  }
  for (const [prefix, variable] of [
    ['main', '--mainFontFamily'],
    ['note', '--noteMainFontFamily'],
  ]) {
    report(
      variable,
      lightDeclarations,
      applyFont(themeState.typography, prefix, variable, lightDeclarations, importedFamilies, urlImport)
    );
  }

  for (const [section, field, variable] of [
    ['typography', 'noteTextSize', '--noteTextFontSize'],
    ['typography', 'noteTextLineHeight', '--noteTextLineHeight'],
    ['layout', 'maxWidth', '--maxWidth'],
  ]) {
    let raw = resolveVariable(variable, lightDeclarations);
    if (urlImport && field === 'noteTextLineHeight' && /^\+?(?:\d+(?:\.\d*)?|\.\d+)px$/i.test(raw)) {
      const textSize = parseConstrainedValue(
        resolveVariable('--noteTextFontSize', lightDeclarations),
        THEME_VALUE_CONSTRAINTS.typography.noteTextSize
      );
      raw = textSize ? String(Number.parseFloat(raw) / Number.parseFloat(textSize)) : null;
    }
    const value = parseConstrainedValue(raw, THEME_VALUE_CONSTRAINTS[section][field]);

    if (value !== null) {
      themeState[section][field] = value;
    }
    report(variable, lightDeclarations, value !== null);
  }

  const leftMargin = parseConstrainedValue(
    resolveVariable('--marginLeft', lightDeclarations),
    THEME_VALUE_CONSTRAINTS.layout.margins
  );
  const rightMargin = parseConstrainedValue(
    resolveVariable('--marginRight', lightDeclarations),
    THEME_VALUE_CONSTRAINTS.layout.margins
  );

  if (leftMargin !== null && leftMargin === rightMargin) {
    themeState.layout.margins = leftMargin;
  }
  for (const variable of ['--marginLeft', '--marginRight']) {
    report(variable, lightDeclarations, leftMargin !== null && leftMargin === rightMargin);
  }

  let titleApplied = false;
  const hasTextSize =
    !urlImport ||
    parseConstrainedValue(
      resolveVariable('--noteTextFontSize', lightDeclarations),
      THEME_VALUE_CONSTRAINTS.typography.noteTextSize
    ) !== null;
  const titleSize = resolveVariable('--noteTitleFontSize', lightDeclarations);

  if (hasTextSize && titleSize !== null && /^\+?(?:\d+(?:\.\d*)?|\.\d+)px$/i.test(titleSize)) {
    const titleScale = Number.parseFloat(titleSize) / Number.parseFloat(themeState.typography.noteTextSize);
    const scaleConstraint = THEME_VALUE_CONSTRAINTS.typography.titleScale;

    if (
      Number.parseFloat(scalePixelSize(themeState.typography.noteTextSize, themeState.typography.titleScale)) ===
      Number.parseFloat(titleSize)
    ) {
      titleApplied = true;
    } else if (titleScale >= scaleConstraint.min && titleScale <= scaleConstraint.max) {
      themeState.typography.titleScale = titleScale;
      titleApplied = true;
    } else {
      for (const boundary of [scaleConstraint.min, scaleConstraint.max]) {
        if (
          Number.parseFloat(scalePixelSize(themeState.typography.noteTextSize, boundary)) ===
          Number.parseFloat(titleSize)
        ) {
          themeState.typography.titleScale = boundary;
          titleApplied = true;
          break;
        }
      }
    }
  }

  report('--noteTitleFontSize', lightDeclarations, titleApplied);
  if (urlImport) {
    reportUnmappedVariables(themeState, lightDeclarations, imported, skipped);
    if (fontFace) skipped.push({ kind: 'fontFace' });
    if (otherRules) skipped.push({ kind: 'rules' });
  }
  return { imported, skipped };
}

export function applyBlogStylesheets(themeState, sources) {
  return applyStylesheets(
    themeState,
    sources.map((source) => postcss.parse(source)),
    true
  );
}
