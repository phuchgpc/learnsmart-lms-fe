import {describe, expect, it} from 'vitest';
import {
  countLessons,
  givenName,
  lessonNeighbours,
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

const course: CourseDetail = {
  ...summary('c', 'in_progress', 50),
  certificate: null,
  modules: [
    {
      id: 'm2',
      title: 'Chương 2',
      order: 2,
      lessons: [{id: 'l3', title: 'Bài 3', kind: 'survey', order: 1, status: 'not_started'}],
    },
    {
      id: 'm1',
      title: 'Chương 1',
      order: 1,
      lessons: [
        {id: 'l2', title: 'Bài 2', kind: 'scorm', order: 2, status: 'in_progress'},
        {id: 'l1', title: 'Bài 1', kind: 'video', order: 1, status: 'completed'},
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
});
