/**
 * Accent colors: a group's brand color (any HEX) → the set of tokens the UI needs.
 * Pure functions, no DOM — hex values are the one thing this module is about.
 */

/** LearnSmart's own orange: the default accent. Mirrors `--ls-color-orange` in the theme. */
export const LS_ORANGE = '#f58220';

const WHITE = '#ffffff';
const BLACK = '#000000';
/** Text on a fill too pale for white: a deep navy rather than black. */
export const ON_PALE_BRAND = '#002251';

/** The tokens one accent color expands to (CSS: `--ls-color-brand*`, `--ls-color-on-brand`). */
export interface AccentPalette {
  /** Fill: progress, badges, selected bars, hover of the black buttons. */
  brand: string;
  /** Text and icons on white: at least 4.5:1. */
  strong: string;
  /** Soft tint (12%) for placeholders and quiet backgrounds. */
  subtle: string;
  /** Icons and accents on dark surfaces (video player): at least 3:1 on black. */
  bright: string;
  /**
   * Text on a `brand` fill. White by preference (a deliberate brand choice: LS orange too);
   * only a fill that is almost white (`isPale`) gets deep navy text (`ON_PALE_BRAND`).
   */
  onBrand: string;
  /** Glyphs on a `brand` fill: always the better of white or black. */
  ink: string;
}

/** Hand-tuned values of the default accent (the same as the theme's tokens). */
const LS_PALETTE: AccentPalette = {
  brand: LS_ORANGE,
  strong: '#ac5b16',
  subtle: '#fef0e4',
  bright: LS_ORANGE,
  onBrand: WHITE,
  ink: BLACK,
};

const HEX = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;

/** `#RGB` / `#RRGGBB` (with or without `#`, any case) → `#rrggbb`; null when it is not a color. */
export function normalizeHex(input: string): string | null {
  const match = HEX.exec(input.trim());
  const digits = match?.[1]?.toLowerCase();
  if (!digits) return null;
  const full = digits.length === 3 ? [...digits].map(char => char + char).join('') : digits;
  return `#${full}`;
}

type Rgb = readonly [number, number, number];

function toRgb(hex: string): Rgb {
  const value = Number.parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function toHex([red, green, blue]: Rgb): string {
  const channel = (n: number) => Math.round(n).toString(16).padStart(2, '0');
  return `#${channel(red)}${channel(green)}${channel(blue)}`;
}

/** Mixes `from` toward `to` (0 = `from`, 1 = `to`), per sRGB channel. */
function mix(from: Rgb, to: Rgb, amount: number): Rgb {
  return [
    from[0] + (to[0] - from[0]) * amount,
    from[1] + (to[1] - from[1]) * amount,
    from[2] + (to[2] - from[2]) * amount,
  ];
}

/** WCAG relative luminance, 0 (black) – 1 (white). */
function luminance(rgb: Rgb): number {
  const [red, green, blue] = rgb.map(channel => {
    const value = channel / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

/** WCAG contrast ratio between two `#rrggbb` colors, 1 – 21. */
export function contrastRatio(a: string, b: string): number {
  const [light, dark] = [luminance(toRgb(a)), luminance(toRgb(b))].sort((x, y) => y - x) as [
    number,
    number,
  ];
  return (light + 0.05) / (dark + 0.05);
}

/** Whichever of white and black reads better on `background`. */
function bestInk(background: Rgb): string {
  const onWhite = 1.05 / (luminance(background) + 0.05);
  const onBlack = (luminance(background) + 0.05) / 0.05;
  return onWhite >= onBlack ? WHITE : BLACK;
}

/** Walks `from` toward `target` in small steps until `passes` holds (or `target` is reached). */
function shiftUntil(from: Rgb, target: Rgb, passes: (candidate: string) => boolean): string {
  for (let step = 0; step <= 50; step += 1) {
    const candidate = toHex(mix(from, target, step / 50));
    if (passes(candidate)) return candidate;
  }
  return toHex(target);
}

/** The text-on-white contrast a text-sized accent must reach (WCAG AA). */
export const TEXT_CONTRAST = 4.5;
/** The contrast a glyph or ring must reach against its surface (WCAG 1.4.11). */
export const GRAPHIC_CONTRAST = 3;
/** Below this against white a fill is hard to see at all (the picker warns). */
export const PALE_CONTRAST = 1.6;

/** Expands one accent color into the tokens the UI uses. `hex` must be a valid `#rrggbb`. */
export function deriveAccent(hex: string): AccentPalette {
  const brand = normalizeHex(hex);
  if (!brand) throw new Error(`Not a hex color: ${hex}`);
  if (brand === LS_ORANGE) return LS_PALETTE;

  const rgb = toRgb(brand);
  const ink = bestInk(rgb);
  return {
    brand,
    strong: shiftUntil(rgb, toRgb(BLACK), c => contrastRatio(c, WHITE) >= TEXT_CONTRAST),
    subtle: toHex(mix(rgb, toRgb(WHITE), 0.88)),
    bright: shiftUntil(rgb, toRgb(WHITE), c => contrastRatio(c, BLACK) >= GRAPHIC_CONTRAST),
    onBrand: contrastRatio(brand, WHITE) < PALE_CONTRAST ? ON_PALE_BRAND : WHITE,
    ink,
  };
}

/** True when the accent barely shows on a white page (progress rings, selected bars). */
export function isPale(hex: string): boolean {
  const normalized = normalizeHex(hex);
  return normalized !== null && contrastRatio(normalized, WHITE) < PALE_CONTRAST;
}

/** A value to store: `null` (the default) for LS orange, else the normalized hex. */
export function accentToStore(input: string): string | null {
  const hex = normalizeHex(input);
  return hex === null || hex === LS_ORANGE ? null : hex;
}

/** True when a palette's ink is black (so a glyph on the fill needs `text-black`). */
export const inkIsBlack = (ink: string): boolean => ink === BLACK;
