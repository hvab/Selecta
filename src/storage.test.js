import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { clearSession, loadSession, saveSession, SESSION_STORAGE_KEY, SESSION_STORAGE_VERSION } from './storage.js';
import { appendRandomHistory, createRandomHistory } from './randomHistory.js';
import { createEmptyFieldLocks } from './theme/fieldLocks.js';
import { initialThemeState } from './theme/model.js';

const originalLocalStorage = globalThis.localStorage;

function createMemoryStorage() {
  const items = new Map();

  return {
    getItem(key) {
      return items.has(key) ? items.get(key) : null;
    },
    removeItem(key) {
      items.delete(key);
    },
    setItem(key, value) {
      items.set(key, String(value));
    },
  };
}

function setLocalStorage(storage) {
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: storage,
  });
}

afterEach(() => {
  setLocalStorage(originalLocalStorage);
});

for (const shellAppearance of ['light', 'dark']) {
  test(`saves and loads a valid ${shellAppearance} session`, () => {
    setLocalStorage(createMemoryStorage());
    const themeState = structuredClone(initialThemeState);
    const fieldLocks = createEmptyFieldLocks();

    themeState.meta.displayName = 'Saved Theme';
    fieldLocks.palette.link = true;
    const session = {
      themeState,
      fieldLocks,
      uiState: {
        sidebarWidth: 512,
        folderNameEdited: true,
        themeMode: 'dark',
        shellAppearance,
      },
    };
    saveSession(session);

    assert.deepEqual(loadSession(), { ...session, randomHistory: createRandomHistory() });
  });
}

for (const shellAppearance of ['system', undefined]) {
  test(`ignores a legacy session with ${shellAppearance ?? 'missing'} shell appearance`, () => {
    setLocalStorage(createMemoryStorage());
    localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({
        version: SESSION_STORAGE_VERSION,
        themeState: structuredClone(initialThemeState),
        fieldLocks: createEmptyFieldLocks(),
        uiState: {
          sidebarWidth: 416,
          folderNameEdited: false,
          shellAppearance,
        },
      })
    );

    assert.equal(loadSession(), null);
  });
}

test('clears a saved session', () => {
  setLocalStorage(createMemoryStorage());
  saveSession({
    themeState: structuredClone(initialThemeState),
    fieldLocks: createEmptyFieldLocks(),
    uiState: {
      sidebarWidth: 416,
      folderNameEdited: false,
      shellAppearance: 'light',
    },
  });

  assert.notEqual(loadSession(), null);
  clearSession();

  assert.equal(loadSession(), null);
});

test('returns null for unsupported session version', () => {
  setLocalStorage(createMemoryStorage());
  localStorage.setItem(
    SESSION_STORAGE_KEY,
    JSON.stringify({
      version: 999,
      themeState: structuredClone(initialThemeState),
      fieldLocks: createEmptyFieldLocks(),
      uiState: {
        sidebarWidth: 416,
        folderNameEdited: false,
        shellAppearance: 'light',
      },
    })
  );

  assert.equal(loadSession(), null);
});

test('returns null for invalid session shape', () => {
  setLocalStorage(createMemoryStorage());
  localStorage.setItem(
    SESSION_STORAGE_KEY,
    JSON.stringify({
      version: SESSION_STORAGE_VERSION,
      themeState: structuredClone(initialThemeState),
      fieldLocks: createEmptyFieldLocks(),
      uiState: {
        sidebarWidth: '416px',
        folderNameEdited: false,
        shellAppearance: 'light',
      },
    })
  );

  assert.equal(loadSession(), null);
});

test('returns null for invalid session JSON', () => {
  setLocalStorage(createMemoryStorage());
  localStorage.setItem(SESSION_STORAGE_KEY, '{');

  assert.equal(loadSession(), null);
});

test('ignores unavailable localStorage', () => {
  setLocalStorage({
    getItem() {
      throw new Error('blocked');
    },
    removeItem() {
      throw new Error('blocked');
    },
    setItem() {
      throw new Error('blocked');
    },
  });

  assert.doesNotThrow(() =>
    saveSession({
      themeState: structuredClone(initialThemeState),
      fieldLocks: createEmptyFieldLocks(),
      uiState: {
        sidebarWidth: 416,
        folderNameEdited: false,
      },
    })
  );
  assert.equal(loadSession(), null);
  assert.doesNotThrow(() => clearSession());
});

test('ignores sessions with unsupported theme parents', () => {
  setLocalStorage(createMemoryStorage());

  for (const basedOn of ['', 'acute', 'missing-parent']) {
    const themeState = structuredClone(initialThemeState);
    themeState.meta.basedOn = basedOn;
    saveSession({
      themeState,
      fieldLocks: createEmptyFieldLocks(),
      uiState: { sidebarWidth: 416, folderNameEdited: false, shellAppearance: 'light' },
    });

    assert.equal(loadSession(), null);
  }
});

test('ignores sessions with overflowing numeric theme values', () => {
  setLocalStorage(createMemoryStorage());

  for (const key of ['titleScale', 'noteTextLineHeight']) {
    for (const value of ['1e999', '-1e999']) {
      const themeState = structuredClone(initialThemeState);
      themeState.typography[key] = 'overflow-marker';
      const json = JSON.stringify({
        version: SESSION_STORAGE_VERSION,
        themeState,
        fieldLocks: createEmptyFieldLocks(),
        uiState: { sidebarWidth: 416, folderNameEdited: false, shellAppearance: 'light' },
      }).replace('"overflow-marker"', value);
      localStorage.setItem(SESSION_STORAGE_KEY, json);

      assert.equal(loadSession(), null);
    }
  }
});

test('restores finite theme values with current light and dark shell state', () => {
  setLocalStorage(createMemoryStorage());

  for (const shellAppearance of ['light', 'dark']) {
    const themeState = structuredClone(initialThemeState);
    themeState.typography.titleScale = 2;
    themeState.typography.noteTextLineHeight = 1.9;
    const uiState = { sidebarWidth: 416, folderNameEdited: false, shellAppearance };
    const fieldLocks = createEmptyFieldLocks();
    saveSession({ themeState, fieldLocks, uiState });

    assert.deepEqual(loadSession(), { themeState, fieldLocks, uiState, randomHistory: createRandomHistory() });
  }
});

test('restores history and cursor separately from a manually edited working theme', () => {
  setLocalStorage(createMemoryStorage());
  const themeState = structuredClone(initialThemeState);
  themeState.meta.folderName = '';
  let randomHistory = appendRandomHistory(createRandomHistory(), themeState);
  themeState.meta.displayName = 'Second';
  randomHistory = appendRandomHistory(randomHistory, themeState);
  randomHistory.index = 0;
  themeState.meta.displayName = 'Edited';
  const session = {
    themeState,
    fieldLocks: createEmptyFieldLocks(),
    uiState: { sidebarWidth: 416, folderNameEdited: true, shellAppearance: 'light' },
    randomHistory,
  };
  saveSession(session);

  assert.deepEqual(loadSession(), session);
});

test('drops malformed history without losing the current working session', () => {
  setLocalStorage(createMemoryStorage());
  const session = {
    themeState: structuredClone(initialThemeState),
    fieldLocks: createEmptyFieldLocks(),
    uiState: { sidebarWidth: 416, folderNameEdited: false, shellAppearance: 'dark' },
  };
  const invalidTheme = structuredClone(initialThemeState);
  invalidTheme.palette.link = 'invalid';
  for (const randomHistory of [
    null,
    {},
    { entries: [invalidTheme], index: 0 },
    { entries: [initialThemeState], index: 1 },
  ]) {
    saveSession({ ...session, randomHistory });
    assert.deepEqual(loadSession(), { ...session, randomHistory: createRandomHistory() });
  }
});
