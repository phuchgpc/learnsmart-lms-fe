import {deriveAccent, normalizeHex, type AccentPalette} from '@/lib/color/accent';

/**
 * What the app is asked to wear as its accent color:
 * - `loading`: the color is still being fetched → black, so the UI never flashes the wrong one;
 * - `ready` with a color: that group's color;
 * - `ready` without one: the LearnSmart default (orange).
 */
export type AccentSource = {status: 'loading'} | {status: 'ready'; color: string | null};

/** Black while loading: neutral, and the same as the app's primary buttons. */
export const ACCENT_LOADING_COLOR = '#000000';

/** The CSS custom properties of the theme (`localTokens` in learnsmartTheme.ts) that one palette sets. */
export const ACCENT_VARIABLES = {
  brand: '--ls-color-brand',
  strong: '--ls-color-brand-strong',
  subtle: '--ls-color-brand-subtle',
  bright: '--ls-color-brand-bright',
  onBrand: '--ls-color-on-brand',
  ink: '--ls-color-brand-ink',
} as const satisfies Record<keyof AccentPalette, string>;

/** The palette to override the theme with; null = leave the theme's own (the default orange). */
export function accentPalette(source: AccentSource | null): AccentPalette | null {
  if (!source) return null;
  if (source.status === 'loading') return deriveAccent(ACCENT_LOADING_COLOR);
  const hex = source.color ? normalizeHex(source.color) : null;
  return hex ? deriveAccent(hex) : null;
}

/** `--name: value;` declarations of a palette. */
export function accentDeclarations(palette: AccentPalette): string {
  return (Object.keys(ACCENT_VARIABLES) as (keyof AccentPalette)[])
    .map(key => `${ACCENT_VARIABLES[key]}:${palette[key]};`)
    .join('');
}

/**
 * The stylesheet text for a source. The theme declares the tokens inside a cascade layer, so a
 * plain (unlayered) rule on every themed element — `<html>` for portals, the `<Theme>` wrapper
 * for the app — wins whatever its specificity. Empty for the default.
 */
export function accentCss(source: AccentSource | null): string {
  const palette = accentPalette(source);
  return palette ? `[data-astryx-theme]{${accentDeclarations(palette)}}` : '';
}
