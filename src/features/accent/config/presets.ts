import {LS_ORANGE} from '@/lib/color/accent';

/**
 * Colors offered when a group picks its accent. The one place besides the theme and the color
 * maths where hex values live: the app's palette is locked, and these are data the user picks
 * from. The names are in `content.admin.group.edit.accent.presets`.
 *
 * All read well as a fill with white text (4.5:1 or close) and as text darkened for white
 * backgrounds. The first is the LearnSmart default, stored as "no color".
 */
export const ACCENT_PRESETS = [
  {key: 'orange', hex: LS_ORANGE},
  {key: 'red', hex: '#dc2626'},
  {key: 'pink', hex: '#db2777'},
  {key: 'purple', hex: '#7c3aed'},
  {key: 'blue', hex: '#2563eb'},
  {key: 'cyan', hex: '#0891b2'},
  {key: 'teal', hex: '#0d9488'},
  {key: 'green', hex: '#16a34a'},
  {key: 'slate', hex: '#334155'},
] as const;

export type AccentPresetKey = (typeof ACCENT_PRESETS)[number]['key'];
