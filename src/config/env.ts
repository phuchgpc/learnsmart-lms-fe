import {z} from 'zod';

const envSchema = z.object({
  VITE_API_BASE_URL: z
    .url({message: 'VITE_API_BASE_URL must be an absolute URL'})
    .transform(url => url.replace(/\/+$/, '')),
});

const parsed = envSchema.safeParse(import.meta.env);

if (!parsed.success) {
  throw new Error(
    `Invalid environment variables — copy .env.example to .env.local.\n${z.prettifyError(parsed.error)}`,
  );
}

export const env = {
  apiBaseUrl: parsed.data.VITE_API_BASE_URL,
  isDev: import.meta.env.DEV,
} as const;
