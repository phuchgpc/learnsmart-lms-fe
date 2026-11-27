import authVisualUrl from '@/assets/auth/auth-visual.svg';

/**
 * Image on the right half of every auth screen (hidden on small screens).
 * To change it: drop the file in src/assets/auth/ and point `src` at it.
 * `alt` stays empty while the image is decorative; describe it if it carries meaning.
 */
export const authVisual = {
  src: authVisualUrl,
  alt: '',
} as const;
