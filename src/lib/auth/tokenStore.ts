/**
 * In-memory access token (SAD 5.3: never persisted; the refresh token lives in an
 * HttpOnly cookie on the backend host). Subscribers are told when the token changes,
 * e.g. so the auth context can react to a session that expired mid-request.
 */
type Listener = (token: string | null) => void;

let accessToken: string | null = null;
const listeners = new Set<Listener>();

export const tokenStore = {
  get(): string | null {
    return accessToken;
  },
  set(token: string | null): void {
    if (token === accessToken) return;
    accessToken = token;
    listeners.forEach(listener => listener(token));
  },
  clear(): void {
    tokenStore.set(null);
  },
  subscribe(listener: Listener): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};
