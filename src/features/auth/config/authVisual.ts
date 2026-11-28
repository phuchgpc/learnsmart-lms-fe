import authVisualLarge from '@/assets/auth/login-hands-2048.webp';
import authVisualSmall from '@/assets/auth/login-hands-1280.webp';

/**
 * Image on the right half of every auth screen (hidden below 1024px).
 * To change it: drop WebP files in src/assets/auth/ (1280 and 2048px wide) and point at them.
 * `alt` stays empty while the image is decorative; describe it if it carries meaning.
 */
export const authVisual = {
  src: authVisualSmall,
  srcSet: `${authVisualSmall} 1280w, ${authVisualLarge} 2048w`,
  /**
   * The 3:2 photo is cover-cropped to the full screen height, so it renders about 1.5× the
   * viewport height wide. Below 1024px it is hidden: take the smallest file.
   */
  sizes: '(min-width: 1024px) 150vh, 1px',
  alt: '',
} as const;
