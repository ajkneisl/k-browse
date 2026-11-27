// localStorage backed by SQLite on native; installed once, before anything reads it.
import 'expo-sqlite/localStorage/install';

import { useState } from 'react';

export function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = globalThis.localStorage?.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function writeJSON(key: string, value: unknown) {
  globalThis.localStorage?.setItem(key, JSON.stringify(value));
}

/** `useState` that persists across launches. */
export function usePersistedState<T>(key: string, initial: T): [T, (value: T) => void] {
  const [value, setValue] = useState<T>(() => readJSON(key, initial));
  const set = (next: T) => {
    setValue(next);
    writeJSON(key, next);
  };
  return [value, set];
}
