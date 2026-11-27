/**
 * OAuth tokens (integration doc §2.6).
 * - Access token: memory only (lives 1 day; re-obtained from the refresh token after a reload).
 * - Refresh token: persisted so a reload or a new tab keeps the session (lives 14 days,
 *   rotates on every refresh — always store the new one). Change REFRESH_STORAGE to
 *   `sessionStorage` to end sessions when the browser tab closes (less XSS exposure).
 * Listeners hear access-token changes; `null` means signed out (also from another tab).
 */
type Listener = (accessToken: string | null) => void;

const REFRESH_KEY = 'learnsmart.refresh_token';

function getStorage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null; // storage blocked (privacy mode): session lasts until reload
  }
}

const REFRESH_STORAGE = getStorage();
let memoryRefreshToken: string | null = null;
let accessToken: string | null = null;
const listeners = new Set<Listener>();

function notify() {
  listeners.forEach(listener => listener(accessToken));
}

function readRefresh(): string | null {
  try {
    return REFRESH_STORAGE?.getItem(REFRESH_KEY) ?? memoryRefreshToken;
  } catch {
    return memoryRefreshToken;
  }
}

function writeRefresh(token: string | null) {
  memoryRefreshToken = token;
  try {
    if (token) REFRESH_STORAGE?.setItem(REFRESH_KEY, token);
    else REFRESH_STORAGE?.removeItem(REFRESH_KEY);
  } catch {
    // keep the in-memory copy only
  }
}

export const tokenStore = {
  getAccess(): string | null {
    return accessToken;
  },
  /** Read on demand so tabs pick up a token rotated by another tab. */
  getRefresh(): string | null {
    return readRefresh();
  },
  setTokens({access, refresh}: {access: string; refresh: string}): void {
    writeRefresh(refresh);
    if (access === accessToken) return;
    accessToken = access;
    notify();
  },
  clear(): void {
    writeRefresh(null);
    if (accessToken === null) return;
    accessToken = null;
    notify();
  },
  subscribe(listener: Listener): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};

// Signing out in one tab signs out the others.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', event => {
    if (event.key === REFRESH_KEY && event.newValue === null && accessToken !== null) {
      accessToken = null;
      notify();
    }
  });
}
