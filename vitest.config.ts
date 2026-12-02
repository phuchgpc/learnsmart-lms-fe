import {defineConfig, mergeConfig} from 'vitest/config';
import viteConfig from './vite.config.ts';

export default defineConfig(configEnv =>
  mergeConfig(viteConfig(configEnv), {
    test: {
      environment: 'node',
      include: ['src/**/*.test.ts'],
      env: {
        VITE_API_URL: process.env.VITE_API_URL ?? 'http://api.test',
        VITE_OAUTH_CLIENT_ID: 'lms-default-client',
        VITE_API_MOCK: 'false',
        VITE_MOCK_DELAY_MS: '0',
      },
    },
  }),
);
