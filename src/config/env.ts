import {z} from 'zod';

const flag = z
  .enum(['true', 'false'])
  .default('false')
  .transform(value => value === 'true');

const envSchema = z.object({
  /** Backend host, without `/api/v1` (e.g. http://localhost:8000). */
  VITE_API_URL: z
    .url({error: 'VITE_API_URL must be an absolute URL'})
    .transform(url => url.replace(/\/+$/, '')),
  /** Public OAuth2 client (no secret). Backend default: lms-default-client. */
  VITE_OAUTH_CLIENT_ID: z.string().min(1).default('lms-default-client'),
  /** Cloudflare Turnstile site key; empty when Turnstile is off. */
  VITE_TURNSTILE_SITE_KEY: z
    .string()
    .optional()
    .transform(value => value || undefined),
  /** `true`: answer API calls in the browser with mock data (src/mocks). */
  VITE_API_MOCK: flag,
  /** Simulated network latency for mocked calls, in ms. */
  VITE_MOCK_DELAY_MS: z.coerce.number().int().min(0).default(400),
});

/**
 * Runtime configuration written by the Docker entrypoint into /env-config.js
 * (`window.__LMS_ENV__`). Non-empty values win over the build-time `import.meta.env`, so one
 * image serves every environment. Empty in dev, where `.env.local` applies.
 */
export function mergeRuntimeEnv(
  buildEnv: Record<string, unknown>,
  runtimeEnv: Record<string, unknown> | undefined,
): Record<string, unknown> {
  const merged = {...buildEnv};
  for (const [key, value] of Object.entries(runtimeEnv ?? {})) {
    if (typeof value === 'string' && value !== '') merged[key] = value;
  }
  return merged;
}

declare global {
  interface Window {
    __LMS_ENV__?: Record<string, unknown>;
  }
}

const parsed = envSchema.safeParse(
  mergeRuntimeEnv(import.meta.env, typeof window === 'undefined' ? undefined : window.__LMS_ENV__),
);

if (!parsed.success) {
  throw new Error(
    `Invalid environment variables — copy .env.example to .env.local.\n${z.prettifyError(parsed.error)}`,
  );
}

const data = parsed.data;

export const env = {
  apiUrl: data.VITE_API_URL,
  /** REST API root. */
  apiBaseUrl: `${data.VITE_API_URL}/api/v1`,
  /** OAuth2 endpoints root (token, revoke) — not under /api/v1. */
  oauthBaseUrl: `${data.VITE_API_URL}/o`,
  oauthClientId: data.VITE_OAUTH_CLIENT_ID,
  turnstileSiteKey: data.VITE_TURNSTILE_SITE_KEY,
  useMock: data.VITE_API_MOCK,
  mockDelayMs: data.VITE_MOCK_DELAY_MS,
  /** Language of API messages and system emails (Accept-Language). */
  locale: 'vi',
  isDev: import.meta.env.DEV,
} as const;
