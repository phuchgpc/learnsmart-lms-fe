import {useCallback, useState} from 'react';

function read(key: string, fallback: boolean): boolean {
  try {
    const value = localStorage.getItem(key);
    return value === null ? fallback : value === 'true';
  } catch {
    return fallback; // storage blocked (private mode, policies)
  }
}

/** A per-browser UI preference (e.g. a collapsed sidebar) kept in localStorage. */
export function useStoredFlag(key: string, fallback = false) {
  const [value, setValue] = useState(() => read(key, fallback));

  const set = useCallback(
    (next: boolean) => {
      setValue(next);
      try {
        localStorage.setItem(key, String(next));
      } catch {
        // not persisted; the in-memory value still applies
      }
    },
    [key],
  );

  return [value, set] as const;
}
