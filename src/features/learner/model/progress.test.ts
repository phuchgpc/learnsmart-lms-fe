import {describe, expect, it} from 'vitest';
import {
  countLessons,
  givenName,
  lessonNeighbours,
  moduleCounts,
  nextLesson,
  pickResumeCourse,
  summarizeCourses,
} from './progress';
import type {CourseDetail, CourseSummary} from './types';

const summary = (id: string, status: CourseSummary['status'], percent: number): CourseSummary => ({
  id,
  title: id,
  description: '',
  thumbnail_url: null,
  estimated_minutes: null,
  status,
  percent,
});

const FLAGS = {is_optional: false, is_locked: false};

const course: CourseDetail = {
  ...summary('c', 'in_progress', 50),
  group_id: 'g1',
  learning_mode: 'free',
  certificate: null,
  modules: [
    {
      id: 'm2',
      title: 'Chương 2',
      order: 2,
      lessons: [
        {id: 'l3', title: 'Bài 3', kind: 'survey', order: 1, status: 'not_started', ...FLAGS},
      ],
    },
    {
      id: 'm1',
      title: 'Chương 1',
      order: 1,
      lessons: [
        {id: 'l2', title: 'Bài 2', kind: 'scorm', order: 2, status: 'in_progress', ...FLAGS},
        {id: 'l1', title: 'Bài 1', kind: 'video', order: 1, status: 'completed', ...FLAGS},
      ],
    },
  ],
};

describe('learner progress helpers', () => {
  it('reads lessons in module/lesson order and resumes the lesson in progress', () => {
    expect(nextLesson(course)?.id).toBe('l2');
    expect(lessonNeighbours(course, 'l2')).toMatchObject({
      previous: {id: 'l1'},
      current: {id: 'l2', moduleTitle: 'Chương 1'},
      next: {id: 'l3'},
    });
    expect(lessonNeighbours(course, 'missing').current).toBeUndefined();
  });

  it('starts a finished course over from the first lesson', () => {
    const done: CourseDetail = {
      ...course,
      modules: course.modules.map(m => ({
        ...m,
        lessons: m.lessons.map(l => ({...l, status: 'completed' as const})),
      })),
    };
    expect(nextLesson(done)?.id).toBe('l1');
  });

  it('counts lessons by kind', () => {
    expect(countLessons(course)).toEqual({
      modules: 2,
      lessons: 3,
      completed: 1,
      required: 3,
      requiredCompleted: 1,
      optional: 0,
      byKind: {video: 1, scorm: 1, survey: 1},
    });
  });

  it('summarizes progress and picks the course to resume', () => {
    const courses = [
      summary('a', 'completed', 100),
      summary('b', 'in_progress', 25),
      summary('c', 'in_progress', 60),
      summary('d', 'not_started', 0),
    ];
    expect(summarizeCourses(courses)).toEqual({total: 4, completed: 1, percent: 46});
    expect(pickResumeCourse(courses)?.id).toBe('c');
    expect(pickResumeCourse([summary('x', 'completed', 100)])).toBeUndefined();
    expect(summarizeCourses([])).toEqual({total: 0, completed: 0, percent: 0});
  });

  it('greets by the given name', () => {
    expect(givenName('  Nguyễn Văn An ')).toBe('An');
  });

  describe('group rules (sequential, optional lessons)', () => {
    // l1 done, l2 open (required, in progress), l3 locked behind l2, l4 optional and open.
    const gated: CourseDetail = {
      ...course,
      learning_mode: 'sequential',
      modules: [
        {
          id: 'm1',
          title: 'Chương 1',
          order: 1,
          lessons: [
            {id: 'l1', title: 'Bài 1', kind: 'video', order: 1, status: 'completed', ...FLAGS},
            {id: 'l2', title: 'Bài 2', kind: 'scorm', order: 2, status: 'not_started', ...FLAGS},
            {
              id: 'l3',
              title: 'Bài 3',
              kind: 'video',
              order: 3,
              status: 'not_started',
              is_optional: false,
              is_locked: true,
            },
            {
              id: 'l4',
              title: 'Bài 4',
              kind: 'survey',
              order: 4,
              status: 'not_started',
              is_optional: true,
              is_locked: false,
            },
          ],
        },
      ],
    };

    it('never offers a locked lesson to start or continue', () => {
      expect(nextLesson(gated)?.id).toBe('l2');
      const noneStarted: CourseDetail = {
        ...gated,
        modules: gated.modules.map(m => ({
          ...m,
          lessons: m.lessons.map(l => ({...l, status: 'not_started' as const})),
        })),
      };
      expect(nextLesson(noneStarted)?.id).toBe('l1');
    });

    it('skips locked lessons when paging', () => {
      expect(lessonNeighbours(gated, 'l2').next?.id).toBe('l4');
      expect(lessonNeighbours(gated, 'l4').previous?.id).toBe('l2');
      expect(lessonNeighbours(gated, 'l1').next?.id).toBe('l2');
    });

    it('counts only required lessons toward completion', () => {
      expect(countLessons(gated)).toMatchObject({
        lessons: 4,
        required: 3,
        requiredCompleted: 1,
        optional: 1,
      });
      expect(moduleCounts(gated.modules[0]!.lessons)).toEqual({
        required: 3,
        requiredDone: 1,
        optional: 1,
      });
    });
  });
});
