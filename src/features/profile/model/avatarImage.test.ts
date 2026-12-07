import {describe, expect, it} from 'vitest';
import {
  AVATAR_RULES,
  inspectAvatar,
  readImageInfo,
  sniffImageType,
  squareCrop,
} from './avatarImage';
import {
  exeBytes,
  jpegBytes,
  pngBytes,
  svgBytes,
  webpExtendedBytes,
  webpLosslessBytes,
  webpLossyBytes,
} from './imageBytes.fixtures';

describe('avatar files are judged by their bytes', () => {
  it('reads the type and size of PNG, JPEG and the three kinds of WebP', () => {
    expect(readImageInfo(pngBytes(640, 480))).toEqual({type: 'image/png', width: 640, height: 480});
    expect(readImageInfo(jpegBytes(4032, 3024))).toEqual({
      type: 'image/jpeg',
      width: 4032,
      height: 3024,
    });
    expect(readImageInfo(webpLossyBytes(800, 600))).toMatchObject({width: 800, height: 600});
    expect(readImageInfo(webpLosslessBytes(300, 200))).toMatchObject({width: 300, height: 200});
    expect(readImageInfo(webpExtendedBytes(2000, 1500))).toEqual({
      type: 'image/webp',
      width: 2000,
      height: 1500,
    });
  });

  it('refuses what is not a JPEG, PNG or WebP, whatever the file is called', () => {
    expect(sniffImageType(svgBytes())).toBeNull();
    expect(sniffImageType(exeBytes())).toBeNull();
    expect(inspectAvatar(svgBytes(), 100)).toEqual({problem: 'type'});
    expect(inspectAvatar(exeBytes(), 100)).toEqual({problem: 'type'});
    // The right signature with a broken header cannot be read.
    expect(inspectAvatar(new Uint8Array([0xff, 0xd8, 0xff, 0xd9]), 4)).toEqual({
      problem: 'unreadable',
    });
  });

  it('refuses files too heavy, images too small and headers that would exhaust memory', () => {
    expect(inspectAvatar(pngBytes(640, 480), AVATAR_RULES.maxBytes + 1)).toEqual({
      problem: 'size',
    });
    expect(inspectAvatar(pngBytes(100, 400), 1000)).toEqual({problem: 'tooSmall'});
    // A small file claiming 30 000 × 30 000 px (a "decompression bomb"): never decoded.
    expect(inspectAvatar(pngBytes(30_000, 30_000), 1000)).toEqual({problem: 'tooLarge'});
    expect(inspectAvatar(pngBytes(9000, 9000), 1000)).toEqual({problem: 'tooLarge'});
    expect(inspectAvatar(jpegBytes(1024, 768), 300_000)).toMatchObject({
      info: {type: 'image/jpeg'},
    });
  });

  it('crops the centred square and draws it at 512 px at most', () => {
    expect(squareCrop({width: 1600, height: 900})).toEqual({
      sx: 350,
      sy: 0,
      side: 900,
      outputSide: 512,
    });
    expect(squareCrop({width: 200, height: 300})).toEqual({
      sx: 0,
      sy: 50,
      side: 200,
      outputSide: 200,
    });
  });
});
