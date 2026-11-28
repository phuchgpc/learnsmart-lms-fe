import {describe, expect, it} from 'vitest';
import {formatBytes} from '@/lib/format/number';
import {contentTypeFor, fileTypeOf} from './fileTypes';

describe('library file types', () => {
  it('derives the content type the backend expects from the extension', () => {
    expect(contentTypeFor('Báo cáo.XLSX')).toBe(
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    expect(contentTypeFor('script.exe')).toBeNull();
    expect(contentTypeFor('no-extension')).toBeNull();
  });

  it('groups content types into filter types', () => {
    expect(fileTypeOf('application/pdf')).toBe('pdf');
    expect(fileTypeOf('application/msword')).toBe('word');
    expect(fileTypeOf('image/webp')).toBe('image');
    expect(fileTypeOf('text/plain')).toBeNull();
  });

  it('formats sizes for people', () => {
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(24_576)).toBe('24 KB');
    expect(formatBytes(1_572_864)).toBe('1,5 MB');
  });
});
