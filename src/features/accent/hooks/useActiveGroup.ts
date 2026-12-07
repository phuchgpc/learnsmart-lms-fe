import {useCallback, useSyncExternalStore} from 'react';

const STORAGE_KEY = 'learnsmart.active-group';

const listeners = new Set<() => void>();
/** Fallback when storage is blocked (private mode, policies): lasts until the tab closes. */
let memory: string | undefined;

function read(): string | undefined {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? memory;
  } catch {
    return memory;
  }
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  window.addEventListener('storage', onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener('storage', onChange);
  };
}

function write(groupId: string | undefined) {
  memory = groupId;
  try {
    if (groupId) localStorage.setItem(STORAGE_KEY, groupId);
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // not persisted; the in-memory value still applies
  }
  listeners.forEach(notify => notify());
}

/**
 * The group a learner in several groups is looking at (undefined = all of them), remembered
 * per browser. The dashboard's group filter sets it; the accent color follows it.
 */
export function useActiveGroup() {
  const groupId = useSyncExternalStore(subscribe, read, () => undefined);
  const setGroupId = useCallback((next: string | undefined) => write(next), []);
  return [groupId, setGroupId] as const;
}
