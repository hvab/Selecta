export const RANDOM_HISTORY_LIMIT = 50;

export function createRandomHistory() {
  return { entries: [], index: -1 };
}

export function appendRandomHistory(history, themeState, { branch = true } = {}) {
  const entries = branch ? history.entries.slice(0, history.index + 1) : history.entries.slice();
  entries.push(Object.fromEntries(Object.entries(themeState).map(([section, fields]) => [section, { ...fields }])));
  const recent = entries.slice(-RANDOM_HISTORY_LIMIT);

  return { entries: recent, index: recent.length - 1 };
}

export function matchesRandomHistoryEntry(history, themeState) {
  const snapshot = history.entries[history.index];

  return (
    !!snapshot &&
    Object.entries(snapshot).every(([section, fields]) =>
      Object.entries(fields).every(([key, value]) => themeState[section][key] === value)
    )
  );
}
