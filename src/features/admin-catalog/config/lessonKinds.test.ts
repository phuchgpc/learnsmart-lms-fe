import {describe, expect, it} from 'vitest';
import {content} from '@/content/vi';
import {fileProblem, uploadKindOf} from './lessonKinds';

const copy = content.catalog.lesson.validation;
const file = (name: string, size = 10) => new File([new Uint8Array(size)], name);

describe('lesson kinds', () => {
  it('maps lesson kinds to uploads', () => {
    expect(uploadKindOf('video')).toBe('video');
    expect(uploadKindOf('scorm')).toBe('scorm');
    expect(uploadKindOf('survey')).toBeNull();
  });

  it('checks the extension, whatever case', () => {
    expect(fileProblem('video', file('Bài 1.MP4'))).toBeNull();
    expect(fileProblem('video', file('bai-1.mov'))).toBe(copy.fileType.video);
    expect(fileProblem('scorm', file('goi.zip'))).toBeNull();
    expect(fileProblem('scorm', file('goi.rar'))).toBe(copy.fileType.scorm);
  });

  it('checks the size limit', () => {
    const big = file('goi.zip');
    Object.defineProperty(big, 'size', {value: 500 * 1024 ** 2 + 1});
    expect(fileProblem('scorm', big)).toBe(copy.tooLarge.scorm);
  });
});
