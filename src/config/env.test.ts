import {describe, expect, it} from 'vitest';
import {mergeRuntimeEnv} from './env';

describe('mergeRuntimeEnv', () => {
  it('lets non-empty runtime values win over the build-time ones', () => {
    const merged = mergeRuntimeEnv(
      {VITE_API_URL: 'http://build.test', VITE_API_MOCK: 'true'},
      {VITE_API_URL: 'https://api.example.org', VITE_API_MOCK: 'false'},
    );
    expect(merged).toMatchObject({
      VITE_API_URL: 'https://api.example.org',
      VITE_API_MOCK: 'false',
    });
  });

  it('keeps the build-time value when the runtime one is empty or missing', () => {
    const merged = mergeRuntimeEnv(
      {VITE_API_URL: 'http://build.test', VITE_TURNSTILE_SITE_KEY: 'build-key'},
      {VITE_API_URL: '', VITE_TURNSTILE_SITE_KEY: 42},
    );
    expect(merged).toMatchObject({
      VITE_API_URL: 'http://build.test',
      VITE_TURNSTILE_SITE_KEY: 'build-key',
    });
    expect(mergeRuntimeEnv({A: '1'}, undefined)).toEqual({A: '1'});
  });
});
