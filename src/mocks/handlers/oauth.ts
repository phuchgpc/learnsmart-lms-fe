import {HttpResponse, http} from 'msw';
import {env} from '@/config/env';
import {oauthEndpoints} from '@/lib/api/endpoints';
import {commit, findUserByEmail} from '../db';
import {nowIso, oauthPath} from '../lib/http';
import {consumeRefreshToken, issueTokens, revokeToken} from '../lib/session';
import {clearFailures, hit, isLocked, recordFailure} from '../lib/throttle';

/** OAuth2 endpoints (integration doc §2). Errors use the OAuth shape, in English. */
function oauthError(status: number, error: string, description: string, retryAfter?: number) {
  return HttpResponse.json(
    {error, error_description: description},
    {status, headers: retryAfter ? {'Retry-After': String(retryAfter)} : undefined},
  );
}

async function readForm(request: Request): Promise<URLSearchParams> {
  return new URLSearchParams(await request.text());
}

export const oauthHandlers = [
  http.post(oauthPath(oauthEndpoints.token), async ({request}) => {
    const form = await readForm(request);
    if (form.get('client_id') !== env.oauthClientId) {
      return oauthError(401, 'invalid_client', 'Client authentication failed.');
    }

    switch (form.get('grant_type')) {
      case 'password': {
        const wait = hit('login');
        if (wait) return oauthError(429, 'too_many_requests', 'Request was throttled.', wait);

        const email = (form.get('username') ?? '').trim().toLowerCase();
        const password = form.get('password') ?? '';
        if (!email || !password) return oauthError(400, 'invalid_request', 'Missing credentials.');
        if (isLocked(email)) {
          return oauthError(
            429,
            'account_locked',
            'Account locked: too many login attempts.',
            1800,
          );
        }

        const user = findUserByEmail(email);
        // Wrong password, inactive account and "no password yet" look the same (§2.3).
        if (!user || !user.is_active || !user.password || user.password !== password) {
          recordFailure(email);
          return oauthError(400, 'invalid_grant', 'Invalid credentials given.');
        }
        clearFailures(email);
        user.last_login = nowIso();
        commit();
        return HttpResponse.json(issueTokens(user.id));
      }

      case 'refresh_token': {
        const user = consumeRefreshToken(form.get('refresh_token'));
        if (!user) return oauthError(400, 'invalid_grant', 'Invalid refresh token.');
        return HttpResponse.json(issueTokens(user.id));
      }

      default:
        return oauthError(400, 'unsupported_grant_type', 'Unsupported grant type.');
    }
  }),

  http.post(oauthPath(oauthEndpoints.revoke), async ({request}) => {
    revokeToken((await readForm(request)).get('token'));
    return new HttpResponse(null, {status: 200});
  }),
];
