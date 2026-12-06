import {describe, expect, it} from 'vitest';
import {lockedLessonIds} from './access';
import type {CourseDetail, LessonSummary} from './types';

const lesson = (id: string, order: number, status: LessonSummary['status']): LessonSummary => ({
  id,
  title: id,
  kind: 'video',
  order,
  status,
});

const course = (
  statuses: LessonSummary['status'][],
  is_sequential: boolean,
): Pick<CourseDetail, 'is_sequential' | 'modules'> => ({
  is_sequential,
  modules: [
    {
      id: 'm1',
      title: 'M1',
      order: 1,
      lessons: statuses
        .slice(0, 2)
        .map((status, index) => lesson(`l${index + 1}`, index + 1, status)),
    },
    {
      id: 'm2',
      title: 'M2',
      order: 2,
      lessons: statuses.slice(2).map((status, index) => lesson(`l${index + 3}`, index + 1, status)),
    },
  ],
});

describe('lockedLessonIds', () => {
  it('locks nothing in a course taken in free order', () => {
    expect(lockedLessonIds(course(['not_started', 'not_started', 'not_started'], false)).size).toBe(
      0,
    );
    expect(lockedLessonIds({modules: []}).size).toBe(0);
  });

  it('opens only the first lesson of a fresh sequential course', () => {
    const locked = lockedLessonIds(course(['not_started', 'not_started', 'not_started'], true));
    expect([...locked]).toEqual(['l2', 'l3']);
  });

  it('opens the next lesson once the one before is completed, across modules', () => {
    expect([...lockedLessonIds(course(['completed', 'not_started', 'not_started'], true))]).toEqual(
      ['l3'],
    );
    expect(lockedLessonIds(course(['completed', 'completed', 'not_started'], true)).size).toBe(0);
  });

  it('keeps a lesson open once started, even if the one before is not completed', () => {
    const locked = lockedLessonIds(course(['in_progress', 'in_progress', 'not_started'], true));
    expect([...locked]).toEqual(['l3']);
  });
});
