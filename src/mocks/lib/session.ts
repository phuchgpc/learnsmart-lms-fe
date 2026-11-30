import type {HttpResponseResolver, PathParams} from 'msw';
import type {UserRecord} from '../data/records';
import {findUser} from '../db';
import {notAuthenticated} from './http';

/**
 * Mock OAuth tokens. They carry the user id so a session survives a page reload
 * (the mock keeps no server-side session store): `mock-access.<userId>.<nonce>`.
 */
const ACCESS = 'mock-access';
const REFRESH = 'mock-refresh';

/** Refresh tokens already rotated or revoked (this tab's lifetime). */
const revokedRefreshTokens = new Set<string>();

export function issueTokens(userId: string) {
  const nonce = () => crypto.randomUUID().slice(0, 8);
  return {
    access_token: `${ACCESS}.${userId}.${nonce()}`,
    refresh_token: `${REFRESH}.${userId}.${nonce()}`,
    expires_in: 86_400,
    token_type: 'Bearer' as const,
    scope: 'read write',
  };
}

function userFromToken(token: string | null | undefined, kind: string): UserRecord | null {
  if (!token) return null;
  const [prefix, userId] = token.split('.');
  if (prefix !== kind || !userId) return null;
  const user = findUser(userId);
  return user && user.is_active ? user : null;
}

/** Validates and consumes a refresh token (rotation). */
export function consumeRefreshToken(token: string | null): UserRecord | null {
  if (!token || revokedRefreshTokens.has(token)) return null;
  const user = userFromToken(token, REFRESH);
  if (user) revokedRefreshTokens.add(token);
  return user;
}

export function revokeToken(token: string | null): void {
  if (token?.startsWith(REFRESH)) revokedRefreshTokens.add(token);
}

export function authenticatedUser(request: Request): UserRecord | null {
  const header = request.headers.get('Authorization');
  const token = header?.startsWith('Bearer ') ? header.slice(7) : null;
  return userFromToken(token, ACCESS);
}

type Info<Params extends PathParams> = Parameters<HttpResponseResolver<Params>>[0];

/** A handler that receives the signed-in user. */
export type UserResolver<Params extends PathParams> = (
  info: Info<Params> & {user: UserRecord},
) => ReturnType<HttpResponseResolver<Params>>;

/** Resolver that requires a valid Bearer token and receives the user. */
export function withUser<Params extends PathParams = PathParams>(
  resolver: UserResolver<Params>,
): HttpResponseResolver<Params> {
  return info => {
    const user = authenticatedUser(info.request);
    if (!user) return notAuthenticated();
    return resolver({...info, user});
  };
}
