import {describe, expect, it} from 'vitest';
import {deriveAccent} from '@/lib/color/accent';
import {ACCENT_LOADING_COLOR, accentCss, accentDeclarations, accentPalette} from './source';

describe('accent source', () => {
  it('leaves the theme alone (orange) when nothing asks, or the group has no color', () => {
    expect(accentCss(null)).toBe('');
    expect(accentCss({status: 'ready', color: null})).toBe('');
    expect(accentPalette({status: 'ready', color: null})).toBeNull();
  });

  it('is black while loading, never the default orange', () => {
    const loading = accentPalette({status: 'loading'});
    expect(loading?.brand).toBe(ACCENT_LOADING_COLOR);
    expect(loading?.onBrand).toBe('#ffffff');
    expect(accentCss({status: 'loading'})).toContain('--ls-color-brand:#000000;');
  });

  it("writes every token of the group's color on the themed elements", () => {
    const css = accentCss({status: 'ready', color: '#2563EB'});
    const palette = deriveAccent('#2563eb');
    expect(css.startsWith('[data-astryx-theme]{')).toBe(true);
    expect(css).toContain(`--ls-color-brand:${palette.brand};`);
    expect(css).toContain(`--ls-color-brand-strong:${palette.strong};`);
    expect(css).toContain(`--ls-color-brand-subtle:${palette.subtle};`);
    expect(css).toContain(`--ls-color-brand-bright:${palette.bright};`);
    expect(css).toContain(`--ls-color-on-brand:${palette.onBrand};`);
    expect(css).toContain(`--ls-color-brand-ink:${palette.ink};`);
  });

  it('ignores a stored value that is not a color', () => {
    expect(accentCss({status: 'ready', color: 'blue'})).toBe('');
  });

  it('declares one custom property per token', () => {
    expect(accentDeclarations(deriveAccent('#16a34a')).match(/--ls-color-/g)).toHaveLength(6);
  });
});
