/**
 * Placeholder cover / thumbnail images for mock data: simple geometric SVGs in the brand
 * palette, as data URLs (no network, no assets).
 */
const PALETTES = [
  {bg: '#f58220', a: '#000000', b: '#ffffff'},
  {bg: '#000000', a: '#f58220', b: '#ffffff'},
  {bg: '#fef0e4', a: '#f58220', b: '#000000'},
  {bg: '#ffffff', a: '#000000', b: '#f58220'},
] as const;

export function placeholderArt(seed: number): string {
  const {bg, a, b} = PALETTES[seed % PALETTES.length] as (typeof PALETTES)[number];
  const shift = (seed * 37) % 160;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice">
<rect width="640" height="360" fill="${bg}"/>
<circle cx="${460 + shift / 4}" cy="${300 - shift / 3}" r="${150 + (seed % 3) * 20}" fill="${a}"/>
<rect x="${60 + shift / 2}" y="70" width="90" height="90" fill="${b}"/>
<rect x="60" y="250" width="${140 + shift / 2}" height="16" fill="${a}"/>
</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
