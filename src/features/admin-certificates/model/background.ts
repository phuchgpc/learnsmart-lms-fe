import {BACKGROUND_RULES, type PageOrientation} from './types';

/** Why a background image cannot be used (copy: content.certificates.editor.backgroundErrors). */
export type BackgroundProblem = 'type' | 'size' | 'ratio' | 'resolution';

/** The A4 orientation of an image, or null when it is not A4-shaped (√2 ± 3%). */
export function orientationFor(width: number, height: number): PageOrientation | null {
  if (!(width > 0 && height > 0)) return null;
  const ratio = Math.max(width, height) / Math.min(width, height);
  if (Math.abs(ratio - Math.SQRT2) / Math.SQRT2 > BACKGROUND_RULES.ratioTolerance) return null;
  return width >= height ? 'landscape' : 'portrait';
}

/** Checks known before reading the image: type and size. */
export function fileProblem(file: {type: string; size: number}): BackgroundProblem | null {
  if (!(BACKGROUND_RULES.accept as readonly string[]).includes(file.type)) return 'type';
  if (file.size > BACKGROUND_RULES.maxBytes) return 'size';
  return null;
}

/** Checks of the decoded image: A4 proportions, enough pixels to print. */
export function dimensionProblem(width: number, height: number): BackgroundProblem | null {
  if (!orientationFor(width, height)) return 'ratio';
  if (Math.max(width, height) < BACKGROUND_RULES.minLongSide) return 'resolution';
  return null;
}
