/**
 * Avatar files (proposed `POST /me/avatar/`). Shared by the browser, which checks a picked file
 * and re-draws it before upload, and the mock backend, which checks the upload again.
 *
 * What a file has to be is read from its bytes, never from its name or the type the browser
 * guesses from that name: an `.exe` or an SVG renamed `.png` is refused, and so is an image whose
 * header claims a size big enough to exhaust memory while it is decoded (a "decompression
 * bomb"), before anything decodes it.
 */

export const AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export type AvatarType = (typeof AVATAR_TYPES)[number];

export const AVATAR_RULES = {
  /** What the file picker offers (the bytes still decide). */
  accept: ['.jpg', '.jpeg', '.png', '.webp', ...AVATAR_TYPES],
  /** The picked file. */
  maxBytes: 5 * 1024 * 1024,
  /** Shortest side of the picked image, in px. */
  minSide: 128,
  /** Longest side, and the pixel count, the browser agrees to decode. */
  maxSide: 12_000,
  maxPixels: 50_000_000,
  /** The square that is uploaded (smaller images keep their own size). */
  outputSide: 512,
  /** The upload itself, after re-drawing (a 512 px WebP is far below this). */
  uploadMaxBytes: 1024 * 1024,
  /** Bytes read from the start of a file to find its type and size. */
  headBytes: 512 * 1024,
} as const;

export type AvatarProblem = 'type' | 'size' | 'unreadable' | 'tooSmall' | 'tooLarge';

export interface ImageInfo {
  type: AvatarType;
  width: number;
  height: number;
}

const startsWith = (bytes: Uint8Array, signature: readonly number[], at = 0) =>
  signature.every((byte, index) => bytes[at + index] === byte);

const ascii = (bytes: Uint8Array, at: number, length: number) =>
  String.fromCharCode(...bytes.subarray(at, at + length));

const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const JPEG = [0xff, 0xd8, 0xff];

/** The image type the bytes start with, if it is one we take. */
export function sniffImageType(bytes: Uint8Array): AvatarType | null {
  if (startsWith(bytes, PNG)) return 'image/png';
  if (startsWith(bytes, JPEG)) return 'image/jpeg';
  if (bytes.length >= 12 && ascii(bytes, 0, 4) === 'RIFF' && ascii(bytes, 8, 4) === 'WEBP') {
    return 'image/webp';
  }
  return null;
}

const be16 = (b: Uint8Array, at: number) => ((b[at] ?? 0) << 8) | (b[at + 1] ?? 0);
const be32 = (b: Uint8Array, at: number) => be16(b, at) * 0x10000 + be16(b, at + 2);
const le16 = (b: Uint8Array, at: number) => (b[at] ?? 0) | ((b[at + 1] ?? 0) << 8);
const le24 = (b: Uint8Array, at: number) => le16(b, at) | ((b[at + 2] ?? 0) << 16);

/** Width and height in the PNG header (IHDR, always the first chunk). */
function pngSize(b: Uint8Array) {
  if (b.length < 24 || ascii(b, 12, 4) !== 'IHDR') return null;
  return {width: be32(b, 16), height: be32(b, 20)};
}

/** JPEG start-of-frame markers (baseline, progressive, …), which carry the size. */
const SOF_MARKERS = new Set([
  0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf,
]);

/** Walks the JPEG segments up to the frame header. */
function jpegSize(b: Uint8Array) {
  let at = 2;
  while (at + 9 < b.length) {
    if (b[at] !== 0xff) return null;
    const marker = b[at + 1] ?? 0;
    if (marker === 0xff) {
      at += 1; // fill byte
      continue;
    }
    if (SOF_MARKERS.has(marker)) return {height: be16(b, at + 5), width: be16(b, at + 7)};
    if (marker === 0xd9 || marker === 0xda) return null; // end of image / scan data, no frame
    at += 2 + be16(b, at + 2);
  }
  return null;
}

/** The size in the first WebP chunk: lossy (VP8), lossless (VP8L) or extended (VP8X). */
function webpSize(b: Uint8Array) {
  if (b.length < 30) return null;
  switch (ascii(b, 12, 4)) {
    case 'VP8 ':
      if (!startsWith(b, [0x9d, 0x01, 0x2a], 23)) return null;
      return {width: le16(b, 26) & 0x3fff, height: le16(b, 28) & 0x3fff};
    case 'VP8L': {
      if (b[20] !== 0x2f) return null;
      const [b0 = 0, b1 = 0, b2 = 0, b3 = 0] = b.subarray(21, 25);
      return {
        width: 1 + (((b1 & 0x3f) << 8) | b0),
        height: 1 + (((b3 & 0x0f) << 10) | (b2 << 2) | ((b1 & 0xc0) >> 6)),
      };
    }
    case 'VP8X':
      return {width: 1 + le24(b, 24), height: 1 + le24(b, 27)};
    default:
      return null;
  }
}

/** Type and size read from the first bytes of a file; null when it is not an image we take. */
export function readImageInfo(head: Uint8Array): ImageInfo | null {
  const type = sniffImageType(head);
  if (!type) return null;
  const size = {
    'image/png': pngSize,
    'image/jpeg': jpegSize,
    'image/webp': webpSize,
  }[type](head);
  if (!size || size.width <= 0 || size.height <= 0) return null;
  return {type, ...size};
}

/** What is wrong with an image of this size, if anything. */
export function dimensionProblem(
  {width, height}: {width: number; height: number},
  minSide: number = AVATAR_RULES.minSide,
): AvatarProblem | null {
  if (Math.max(width, height) > AVATAR_RULES.maxSide || width * height > AVATAR_RULES.maxPixels) {
    return 'tooLarge';
  }
  return Math.min(width, height) < minSide ? 'tooSmall' : null;
}

/**
 * Checks a file from its first bytes (`head`, the first `AVATAR_RULES.headBytes`) and its size:
 * the image info, or what is wrong with it.
 */
export function inspectAvatar(
  head: Uint8Array,
  byteSize: number,
  {maxBytes = AVATAR_RULES.maxBytes, minSide = AVATAR_RULES.minSide} = {},
): {info: ImageInfo} | {problem: AvatarProblem} {
  if (byteSize > maxBytes) return {problem: 'size'};
  if (!sniffImageType(head)) return {problem: 'type'};
  const info = readImageInfo(head);
  if (!info) return {problem: 'unreadable'};
  const problem = dimensionProblem(info, minSide);
  return problem ? {problem} : {info};
}

/** The centred square of an image, and the side it is drawn at. */
export function squareCrop({width, height}: {width: number; height: number}) {
  const side = Math.min(width, height);
  return {
    sx: Math.floor((width - side) / 2),
    sy: Math.floor((height - side) / 2),
    side,
    outputSide: Math.min(side, AVATAR_RULES.outputSide),
  };
}
