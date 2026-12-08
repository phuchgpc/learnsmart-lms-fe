import {describe, expect, it} from 'vitest';
import {
  accentToStore,
  contrastRatio,
  deriveAccent,
  GRAPHIC_CONTRAST,
  isPale,
  LS_ORANGE,
  normalizeHex,
  ON_PALE_BRAND,
  TEXT_CONTRAST,
} from './accent';

const SAMPLES = [
  '#2563eb',
  '#16a34a',
  '#7c3aed',
  '#dc2626',
  '#ffd600',
  '#0d9488',
  '#000000',
  '#fafafa',
];

describe('normalizeHex', () => {
  it('accepts #RGB and #RRGGBB, with or without #, in any case', () => {
    expect(normalizeHex('#ABC')).toBe('#aabbcc');
    expect(normalizeHex('F58220')).toBe('#f58220');
    expect(normalizeHex('  #2563EB ')).toBe('#2563eb');
  });

  it('rejects anything else', () => {
    for (const bad of ['', '#', '#12', '#12345', '#1234567', 'zzzzzz', 'rgb(1,2,3)', '##fff']) {
      expect(normalizeHex(bad)).toBeNull();
    }
  });
});

describe('deriveAccent', () => {
  it('keeps the hand-tuned LS orange palette, with white text on the fill', () => {
    expect(deriveAccent('#F58220')).toEqual({
      brand: LS_ORANGE,
      strong: '#ac5b16',
      subtle: '#fef0e4',
      bright: LS_ORANGE,
      onBrand: '#ffffff',
      ink: '#000000',
    });
  });

  it.each(SAMPLES)('%s: text on white, glyphs on black and ink on the fill are legible', hex => {
    const palette = deriveAccent(hex);
    expect(palette.brand).toBe(hex);
    expect(contrastRatio(palette.strong, '#ffffff')).toBeGreaterThanOrEqual(TEXT_CONTRAST);
    expect(contrastRatio(palette.bright, '#000000')).toBeGreaterThanOrEqual(GRAPHIC_CONTRAST);
    expect(contrastRatio(palette.ink, palette.brand)).toBeGreaterThanOrEqual(4.5);
    expect(['#ffffff', ON_PALE_BRAND]).toContain(palette.onBrand);
  });

  it('only darkens the strong tone when the accent is not already legible', () => {
    expect(deriveAccent('#1e3a8a').strong).toBe('#1e3a8a');
    expect(deriveAccent('#ffd600').strong).not.toBe('#ffd600');
  });

  it('prefers white text on the fill, and navy only on an almost-white fill', () => {
    expect(deriveAccent('#2563eb').onBrand).toBe('#ffffff');
    // Mid-light fills that once got black text keep white.
    expect(deriveAccent('#16a34a').onBrand).toBe('#ffffff');
    expect(deriveAccent('#f59e0b').onBrand).toBe('#ffffff');
    expect(deriveAccent('#ffd600').onBrand).toBe(ON_PALE_BRAND);
    expect(deriveAccent('#fafafa').onBrand).toBe(ON_PALE_BRAND);
  });

  it('tints the subtle tone toward white', () => {
    const {subtle} = deriveAccent('#2563eb');
    expect(contrastRatio(subtle, '#ffffff')).toBeLessThan(1.3);
    expect(subtle).not.toBe('#ffffff');
  });

  it('rejects a value that is not a color', () => {
    expect(() => deriveAccent('blue')).toThrow();
  });
});

describe('accentToStore', () => {
  it('stores nothing for the default or for invalid input, else the normalized hex', () => {
    expect(accentToStore('#F58220')).toBeNull();
    expect(accentToStore('')).toBeNull();
    expect(accentToStore('nope')).toBeNull();
    expect(accentToStore('#2563EB')).toBe('#2563eb');
    expect(accentToStore('0d9')).toBe('#00dd99');
  });
});

describe('isPale', () => {
  it('flags colors that barely show on white', () => {
    expect(isPale('#fafafa')).toBe(true);
    expect(isPale('#ffff99')).toBe(true);
    expect(isPale('#2563eb')).toBe(false);
    expect(isPale(LS_ORANGE)).toBe(false);
    expect(isPale('nope')).toBe(false);
  });
});
