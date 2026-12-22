import { strToU8, zipSync } from 'fflate';
import { generateThemeCss } from './css.js';
import { THEME_PATH_BY_FORMAT } from './filePaths.js';
import { generateThemeInfo } from './themeInfo.js';
import { serializeTheme } from './serialize.js';
import { isValidThemeState, validateMetadata } from './validation.js';

export function getThemeZipFileName(themeState) {
  return `${themeState.meta.folderName}.zip`;
}

export function getThemeZipEntries(themeState) {
  if (!isValidThemeState(themeState) || Object.keys(validateMetadata(themeState.meta)).length) {
    throw new Error('Invalid theme data for ZIP export.');
  }

  const { folderName } = themeState.meta;
  return {
    [`${folderName}/${THEME_PATH_BY_FORMAT.json}`]: serializeTheme(themeState),
    [`${folderName}/${THEME_PATH_BY_FORMAT.php}`]: generateThemeInfo(themeState),
    [`${folderName}/${THEME_PATH_BY_FORMAT.css}`]: generateThemeCss(themeState),
  };
}

export function generateThemeZip(themeState) {
  return zipSync(
    Object.fromEntries(
      Object.entries(getThemeZipEntries(themeState)).map(([path, content]) => [path, strToU8(content)])
    )
  );
}
