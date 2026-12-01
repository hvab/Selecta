import { createRandomHistory, RANDOM_HISTORY_LIMIT } from './randomHistory.js';
import { META_LOCK_KEYS, PALETTE_LOCK_KEYS, TYPOGRAPHY_LOCK_KEYS, LAYOUT_LOCK_KEYS } from './theme/fieldLocks.js';
import { normalizeTypographyFontSources } from './theme/fonts.js';
import { initialThemeState } from './theme/model.js';
import { isValidThemeField } from './theme/validation.js';

export const SESSION_STORAGE_KEY = 'selecta_session';
export const SESSION_STORAGE_VERSION = 2;

const FIELD_LOCK_KEYS_BY_SECTION = {
  meta: META_LOCK_KEYS,
  palette: PALETTE_LOCK_KEYS,
  darkPalette: PALETTE_LOCK_KEYS,
  typography: TYPOGRAPHY_LOCK_KEYS,
  layout: LAYOUT_LOCK_KEYS,
};

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function getCompatibleSection(value, reference, sectionName) {
  if (!isPlainObject(value)) {
    return null;
  }

  const section = sectionName === 'typography' ? normalizeTypographyFontSources(value) : value;

  return Object.entries(reference).every(([key, referenceValue]) =>
    isValidThemeField(sectionName, key, section[key], referenceValue)
  )
    ? Object.fromEntries(Object.keys(reference).map((key) => [key, section[key]]))
    : null;
}

function getCompatibleThemeState(themeState) {
  if (!isPlainObject(themeState)) {
    return null;
  }

  const compatibleThemeState = {};

  for (const [section, reference] of Object.entries(initialThemeState)) {
    const compatibleSection = getCompatibleSection(themeState[section], reference, section);

    if (!compatibleSection) {
      return null;
    }

    compatibleThemeState[section] = compatibleSection;
  }

  return compatibleThemeState;
}

function getCompatibleRandomHistory(history) {
  if (
    !Array.isArray(history?.entries) ||
    !history.entries.length ||
    history.entries.length > RANDOM_HISTORY_LIMIT ||
    !Number.isInteger(history.index) ||
    history.index < 0 ||
    history.index >= history.entries.length
  ) {
    return createRandomHistory();
  }

  const entries = history.entries.map(getCompatibleThemeState);

  return entries.includes(null) ? createRandomHistory() : { entries, index: history.index };
}

function isValidFieldLocks(fieldLocks) {
  if (!isPlainObject(fieldLocks)) {
    return false;
  }

  return Object.entries(FIELD_LOCK_KEYS_BY_SECTION).every(([section, keys]) => {
    if (!isPlainObject(fieldLocks[section])) {
      return false;
    }

    return keys.every((key) => typeof fieldLocks[section][key] === 'boolean');
  });
}

function isValidUiState(uiState) {
  return (
    isPlainObject(uiState) &&
    Number.isFinite(uiState.sidebarWidth) &&
    typeof uiState.folderNameEdited === 'boolean' &&
    (uiState.themeMode === undefined || uiState.themeMode === 'light' || uiState.themeMode === 'dark') &&
    (uiState.activePaletteMode === undefined ||
      uiState.activePaletteMode === 'light' ||
      uiState.activePaletteMode === 'dark') &&
    (uiState.previewMode === undefined || uiState.previewMode === 'light' || uiState.previewMode === 'dark') &&
    (uiState.shellAppearance === 'light' || uiState.shellAppearance === 'dark')
  );
}

function getCompatibleSession(session) {
  if (
    !isPlainObject(session) ||
    session.version !== SESSION_STORAGE_VERSION ||
    !isValidFieldLocks(session.fieldLocks) ||
    !isValidUiState(session.uiState)
  ) {
    return null;
  }

  const themeState = getCompatibleThemeState(session.themeState);

  return themeState
    ? {
        themeState,
        fieldLocks: session.fieldLocks,
        uiState: session.uiState,
        randomHistory: getCompatibleRandomHistory(session.randomHistory),
      }
    : null;
}

export function saveSession({ themeState, fieldLocks, uiState, randomHistory }) {
  const session = { version: SESSION_STORAGE_VERSION, themeState, fieldLocks, uiState, randomHistory };
  let discardCount = 1;

  while (true) {
    try {
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
      return true;
    } catch (error) {
      // localStorage can be unavailable or full; the app should keep working without persistence.
      if (error?.name !== 'QuotaExceededError' || !session.randomHistory?.entries.length) {
        return false;
      }

      const { entries, index } = session.randomHistory;
      const recent = entries.slice(discardCount);
      session.randomHistory = { entries: recent, index: recent.length ? Math.max(0, index - discardCount) : -1 };
      discardCount *= 2;
    }
  }
}

export function loadSession() {
  try {
    const rawSession = localStorage.getItem(SESSION_STORAGE_KEY);

    if (!rawSession) {
      return null;
    }

    const session = JSON.parse(rawSession);

    return getCompatibleSession(session);
  } catch {
    return null;
  }
}

export function clearSession() {
  try {
    localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // localStorage can be unavailable; reset should still update in-memory state later.
  }
}
