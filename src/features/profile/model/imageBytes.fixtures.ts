/**
 * Test fixtures: the first bytes of image files of a given size (headers only, no pixels).
 * Enough for avatarImage.ts, which reads the type and size from the header.
 */

const text = (value: string) => [...value].map(char => char.charCodeAt(0));
const be32 = (n: number) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
const be16 = (n: number) => [(n >>> 8) & 255, n & 255];
const le16 = (n: number) => [n & 255, (n >>> 8) & 255];
const le24 = (n: number) => [n & 255, (n >>> 8) & 255, (n >>> 16) & 255];
const le32 = (n: number) => [...le16(n & 0xffff), ...le16(n >>> 16)];
const padded = (bytes: number[], length = 64) =>
  new Uint8Array([...bytes, ...new Array<number>(Math.max(0, length - bytes.length)).fill(0)]);

export const pngBytes = (width: number, height: number) =>
  padded([
    0x89,
    0x50,
    0x4e,
    0x47,
    0x0d,
    0x0a,
    0x1a,
    0x0a,
    ...be32(13),
    ...text('IHDR'),
    ...be32(width),
    ...be32(height),
    8,
    6,
    0,
    0,
    0,
  ]);

/** A JPEG with an EXIF (APP1) segment before the frame header, as cameras write them. */
export const jpegBytes = (width: number, height: number) =>
  padded([
    0xff,
    0xd8,
    0xff,
    0xe1,
    ...be16(16),
    ...text('Exif'),
    0,
    0,
    ...new Array<number>(8).fill(0),
    0xff,
    0xc0,
    ...be16(17),
    8,
    ...be16(height),
    ...be16(width),
    3,
  ]);

const riff = (chunk: string, data: number[]) =>
  padded([
    ...text('RIFF'),
    ...le32(0),
    ...text('WEBP'),
    ...text(chunk),
    ...le32(data.length),
    ...data,
  ]);

export const webpLossyBytes = (width: number, height: number) =>
  riff('VP8 ', [0, 0, 0, 0x9d, 0x01, 0x2a, ...le16(width), ...le16(height)]);

export const webpLosslessBytes = (width: number, height: number) =>
  riff('VP8L', [0x2f, ...le32((width - 1) | ((height - 1) << 14))]);

export const webpExtendedBytes = (width: number, height: number) =>
  riff('VP8X', [0, 0, 0, 0, ...le24(width - 1), ...le24(height - 1)]);

/** Not images, whatever their name says. */
export const svgBytes = () => padded(text('<svg xmlns="http://www.w3.org/2000/svg"><script/>'));
export const exeBytes = () => padded([0x4d, 0x5a, 0x90, 0x00]);
