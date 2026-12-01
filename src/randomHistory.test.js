import assert from 'node:assert/strict';
import test from 'node:test';
import { reactive } from 'vue';
import {
  appendRandomHistory,
  createRandomHistory,
  matchesRandomHistoryEntry,
  RANDOM_HISTORY_LIMIT,
} from './randomHistory.js';
import { initialThemeState } from './theme/model.js';

test('records the applied reactive theme independently, including locked and dark values', () => {
  const theme = reactive(structuredClone(initialThemeState));
  theme.meta.folderName = '';
  theme.meta.supportsDarkMode = true;
  theme.darkPalette.link = '#010203';
  const history = appendRandomHistory(createRandomHistory(), theme);

  assert.equal(matchesRandomHistoryEntry(history, theme), true);
  theme.palette.link = '#abcdef';
  theme.darkPalette.link = '#ffffff';
  assert.equal(matchesRandomHistoryEntry(history, theme), false);
  assert.equal(history.entries[0].palette.link, initialThemeState.palette.link);
  assert.equal(history.entries[0].darkPalette.link, '#010203');
  assert.equal(history.entries[0].meta.folderName, '');
});

test('branches at the selected position when appending the next generation', () => {
  const theme = structuredClone(initialThemeState);
  let history = createRandomHistory();
  for (const name of ['A', 'B', 'C']) {
    theme.meta.displayName = name;
    history = appendRandomHistory(history, theme);
  }

  theme.meta.displayName = 'D';
  history = appendRandomHistory({ ...history, index: 1 }, theme);

  assert.deepEqual(
    history.entries.map((entry) => entry.meta.displayName),
    ['A', 'B', 'D']
  );
  assert.equal(history.index, 2);
});

test('keeps the most recent results and their cursor within the configured bound', () => {
  const theme = structuredClone(initialThemeState);
  let history = createRandomHistory();
  assert.equal(matchesRandomHistoryEntry(history, theme), false);

  for (let n = 0; n <= RANDOM_HISTORY_LIMIT; n++) {
    theme.meta.displayName = String(n);
    history = appendRandomHistory(history, theme);
  }

  assert.equal(history.entries.length, RANDOM_HISTORY_LIMIT);
  assert.equal(history.index, RANDOM_HISTORY_LIMIT - 1);
  assert.equal(history.entries[0].meta.displayName, '1');
  assert.equal(matchesRandomHistoryEntry(history, theme), true);
});
