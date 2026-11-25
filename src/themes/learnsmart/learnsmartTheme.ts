import {defineTheme} from '@astryxdesign/core/theme';
import {neutralTheme} from '@astryxdesign/theme-neutral/built';

/**
 * LearnSmart theme — extends Astryx Neutral (black / white / gray, Lucide icons).
 *
 * Color rules:
 * - `--color-accent` stays Neutral's black: primary buttons are black with white text.
 * - LS-orange is a highlight only (progress, selected tab/nav, badges).
 *   Orange on white is 2.6:1, so text in orange uses `--ls-color-orange-strong` (≥4.5:1).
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

  // Brand tokens, exposed to Tailwind in src/styles/index.css (bg-ls-orange, text-ls-orange-strong…).
  localTokens: {
    '--ls-color-orange': '#f58220',
    '--ls-color-orange-strong': '#ac5b16',
    '--ls-color-orange-subtle': '#fef0e4',
  },

  components: {
    // Custom variant: <Badge variant="brand"> — orange tint, dark-orange text (≥4.5:1).
    badge: {
      'variant:brand': {
        backgroundColor: 'var(--ls-color-orange-subtle)',
        color: 'var(--ls-color-orange-strong)',
      },
    },
    'progress-bar-fill': {
      'variant:accent': {backgroundColor: 'var(--ls-color-orange)'},
    },
    'tab-indicator': {
      selected: {backgroundColor: 'var(--ls-color-orange)'},
    },
    'side-nav-item': {
      selected: {boxShadow: 'inset 3px 0 0 var(--ls-color-orange)'},
    },
  },
});
