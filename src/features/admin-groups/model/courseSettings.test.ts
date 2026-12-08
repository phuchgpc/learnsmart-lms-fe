import {describe, expect, it} from 'vitest';
import {
  allLessonIds,
  hasRequiredLesson,
  isSettingsDirty,
  optionalCount,
  setOptional,
} from './courseSettings';
import type {CourseSettings} from './types';

const settings: CourseSettings = {
  learning_mode: 'free',
  allow_seek: true,
  optional_lesson_ids: ['l2'],
  modules: [
    {
      id: 'm1',
      title: 'Chương 1',
      lessons: [
        {id: 'l1', title: 'Bài 1', kind: 'video', order: 1, is_optional: false},
        {id: 'l2', title: 'Bài 2', kind: 'scorm', order: 2, is_optional: true},
      ],
    },
    {
      id: 'm2',
      title: 'Chương 2',
      lessons: [{id: 'l3', title: 'Bài 3', kind: 'survey', order: 1, is_optional: false}],
    },
  ],
};

describe('course settings helpers', () => {
  it('toggles a lesson in the optional list without duplicates', () => {
    expect(setOptional(['l2'], 'l1', true)).toEqual(['l2', 'l1']);
    expect(setOptional(['l2', 'l1'], 'l1', true)).toEqual(['l2', 'l1']);
    expect(setOptional(['l2', 'l1'], 'l2', false)).toEqual(['l1']);
  });

  it('keeps at least one required lesson', () => {
    expect(allLessonIds(settings)).toEqual(['l1', 'l2', 'l3']);
    expect(hasRequiredLesson(settings, ['l1', 'l2'])).toBe(true);
    expect(hasRequiredLesson(settings, ['l1', 'l2', 'l3'])).toBe(false);
  });

  it('counts optional lessons per module', () => {
    expect(optionalCount(settings.modules[0]!, ['l2'])).toEqual({total: 2, optional: 1});
    expect(optionalCount(settings.modules[1]!, ['l2'])).toEqual({total: 1, optional: 0});
  });

  it('detects unsaved changes whatever the order of the ids', () => {
    expect(isSettingsDirty(settings, {learning_mode: 'free', optional_lesson_ids: ['l2']})).toBe(
      false,
    );
    expect(
      isSettingsDirty(
        {...settings, optional_lesson_ids: ['l1', 'l2']},
        {learning_mode: 'free', optional_lesson_ids: ['l2', 'l1']},
      ),
    ).toBe(false);
    expect(
      isSettingsDirty(settings, {learning_mode: 'sequential', optional_lesson_ids: ['l2']}),
    ).toBe(true);
    expect(isSettingsDirty(settings, {learning_mode: 'free', optional_lesson_ids: []})).toBe(true);
  });
});
