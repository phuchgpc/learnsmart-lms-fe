import {defineTheme} from '@astryxdesign/core/theme';
import {neutralTheme} from '@astryxdesign/theme-neutral/built';

/**
 * LearnSmart theme — extends Astryx Neutral (black / white / gray, Lucide icons).
 *
 * Color rules:
 * - `--color-accent` stays Neutral's black: primary buttons are black with white text.
 * - The brand color is a highlight only (progress, selected tab/nav, badges). It is LS-orange
 *   unless a group sets its own: the app then overrides the `--ls-color-brand*` tokens at
 *   runtime (src/features/accent). Orange on white is 2.6:1, so text in the brand color uses
 *   `--ls-color-brand-strong` (≥4.5:1).
 * - Status colors (error / success / warning / info) keep Astryx defaults.
 *
 * Edit this file, then run `npm run theme:build`.
 */

// "Inter Variable" is loaded by learnsmart.fonts.css (wired by `astryx theme add`).
const FONT_FALLBACKS =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';

export const colorModes = ['light'] as const;

export const learnsmartTheme = defineTheme({
  name: 'learnsmart',
  extends: neutralTheme,

  // Inter has a full Vietnamese subset (Figtree from Neutral does not).
  // `typography` replaces the base config, so Neutral's scale and weights are restated.
  typography: {
    scale: {base: 14, ratio: 1.2},
    body: {family: 'Inter Variable', fallbacks: FONT_FALLBACKS},
    heading: {
      family: 'Inter Variable',
      fallbacks: FONT_FALLBACKS,
      weights: {3: 'bold', 4: 'bold'},
    },
    code: {
      family: 'ui-monospace',
      fallbacks: '"SF Mono", Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
    },
  },

  // Brand tokens, exposed to Tailwind in src/styles/index.css.
  // - `--ls-color-orange*`: LearnSmart's own orange. Fixed (certificates, logo).
  // - `--ls-color-brand*`: the accent the UI wears (bg-brand, text-brand-strong…). Orange by
  //   default; a group's accent color replaces them at runtime (src/features/accent).
  //   - brand: fills (progress, badges, selected bars)    - strong: text on white (≥4.5:1)
  //   - subtle: quiet tint                                 - bright: glyphs on dark surfaces
  //   - on-brand: text on a brand fill (white on LS-orange, by design)
  //   - brand-ink: glyphs on a brand fill (best of black or white)
  localTokens: {
    '--ls-color-orange': '#f58220',
    '--ls-color-orange-strong': '#ac5b16',
    '--ls-color-orange-subtle': '#fef0e4',
    '--ls-color-brand': 'var(--ls-color-orange)',
    '--ls-color-brand-strong': 'var(--ls-color-orange-strong)',
    '--ls-color-brand-subtle': 'var(--ls-color-orange-subtle)',
    '--ls-color-brand-bright': 'var(--ls-color-orange)',
    '--ls-color-on-brand': '#ffffff',
    '--ls-color-brand-ink': '#000000',
  },

  components: {
    // Badges are 6px taller than Astryx's 20px (3px more padding above and below).
    // Custom variants:
    // - brand: solid brand color, `on-brand` text — "in progress". White on LS-orange is 2.6:1,
    //   below AA (4.5:1) for small text; for a passing pair use `--ls-color-brand-strong` (5.1:1).
    // - brand-soft: brand tint, dark text — the progress percentage next to it.
    // - neutral-soft: the neutral gray 30% lighter — quiet facts (estimated time).
    badge: {
      base: {paddingBlock: '3px', height: 'calc(var(--spacing-5) + 6px)'},
      'variant:brand': {
        backgroundColor: 'var(--ls-color-brand)',
        color: 'var(--ls-color-on-brand)',
      },
      'variant:brand-soft': {
        backgroundColor: 'var(--ls-color-brand-subtle)',
        color: 'var(--color-on-light)',
      },
      'variant:neutral-soft': {
        backgroundColor:
          'color-mix(in srgb, var(--color-background-gray) 70%, var(--color-background-surface))',
        color: 'var(--color-text-gray)',
      },
    },
    // Black call-to-action turns the brand color on hover (`on-brand` text), fading over 300ms.
    // Astryx's own hover is a 5% black overlay, invisible on a near-black fill. White on
    // LS-orange is 2.6:1 — below the 4.5:1 AA line for button text; swap the fill for
    // `--ls-color-brand-strong` (5.1:1) to pass. Pressed keeps the brand color (the built-in
    // press overlay darkens it). The reduced-motion override is in styles/index.css.
    button: {
      'variant:primary': {
        transition:
          'background-color 300ms ease-in-out, color 300ms ease-in-out, background-image 300ms ease-in-out, opacity 150ms ease-in-out, transform 150ms ease-in-out',
        ':hover': {backgroundColor: 'var(--ls-color-brand)', color: 'var(--ls-color-on-brand)'},
      },
    },
    // Empty-state titles read as a calm note, not a heading shout.
    'empty-state-title': {
      base: {fontWeight: 'var(--font-weight-normal)'},
    },
    'progress-bar-fill': {
      'variant:accent': {backgroundColor: 'var(--ls-color-brand)'},
    },
    'tab-indicator': {
      selected: {backgroundColor: 'var(--ls-color-brand)'},
    },
    // Square on the sidebar's edge (left corners), so the brand-colored selected bar sits flush.
    'side-nav-item': {
      base: {borderTopLeftRadius: '0', borderBottomLeftRadius: '0'},
      selected: {boxShadow: 'inset 3px 0 0 var(--ls-color-brand)'},
    },
  },
});
