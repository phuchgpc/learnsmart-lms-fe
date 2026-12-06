import {describe, expect, it} from 'vitest';
import type {CatalogLesson, CatalogModule} from '../model/types';
import {availableLessonActions, availableModuleActions} from './lessonActions';

const lesson = (patch: Partial<CatalogLesson>): CatalogLesson => ({
  id: 'l',
  title: 'Bài',
  kind: 'video',
  order: 1,
  is_required: false,
  video: null,
  scorm_package: null,
  survey: null,
  ...patch,
});

const module: CatalogModule = {id: 'm', title: 'Chương', order: 1, lessons: []};

describe('lesson and module actions', () => {
  it('offers what fits the lesson', () => {
    expect(availableLessonActions(lesson({}), {moduleCount: 1})).toEqual(['edit', 'remove']);
    const survey = lesson({kind: 'survey'});
    expect(availableLessonActions(survey, {moduleCount: 2})).toEqual([
      'editSurvey',
      'move',
      'remove',
    ]);
    const failed = lesson({
      video: {
        id: 'v',
        original_name: 'a.mp4',
        size_bytes: 1,
        state: 'failed',
        duration_seconds: null,
        error: 'x',
        created_at: '',
      },
    });
    expect(availableLessonActions(failed, {moduleCount: 1})).toEqual(['edit', 'retry', 'remove']);
  });

  it('moves modules only where there is room', () => {
    expect(availableModuleActions(module, {index: 0, count: 1})).toEqual(['rename', 'remove']);
    expect(availableModuleActions(module, {index: 1, count: 3})).toEqual([
      'rename',
      'moveUp',
      'moveDown',
      'remove',
    ]);
  });
});
