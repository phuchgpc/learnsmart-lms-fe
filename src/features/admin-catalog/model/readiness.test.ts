import {describe, expect, it} from 'vitest';
import {courseIssues, hasPendingWork, isPublishable, lessonIssue} from './readiness';
import type {CatalogCourse, CatalogLesson, ScormPackage, VideoAsset} from './types';

const video = (state: VideoAsset['state']): VideoAsset => ({
  id: 'v',
  original_name: 'a.mp4',
  size_bytes: 1,
  state,
  duration_seconds: null,
  error: null,
  created_at: '',
});

const pkg = (state: ScormPackage['state']): ScormPackage => ({
  id: 's',
  original_name: 'a.zip',
  size_bytes: 1,
  state,
  version: null,
  error: null,
  created_at: '',
});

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

const course = (lessons: CatalogLesson[]): CatalogCourse => ({
  id: 'c',
  title: 'Khoá',
  description: '',
  thumbnail_url: null,
  status: 'draft',
  module_count: 1,
  lesson_count: lessons.length,
  group_count: 0,
  groups: [],
  is_required: false,
  is_sequential: false,
  admins: [],
  updated_at: '',
  modules: [{id: 'm', title: 'Chương 1', order: 1, lessons}],
});

describe('lesson readiness', () => {
  it('needs content that finished processing', () => {
    expect(lessonIssue(lesson({}))).toBe('no_content');
    expect(lessonIssue(lesson({video: video('processing')}))).toBe('processing');
    expect(lessonIssue(lesson({video: video('failed')}))).toBe('failed');
    expect(lessonIssue(lesson({video: video('ready')}))).toBeNull();
    expect(lessonIssue(lesson({kind: 'scorm', scorm_package: pkg('invalid')}))).toBe('invalid');
    expect(lessonIssue(lesson({kind: 'scorm', scorm_package: pkg('ready')}))).toBeNull();
    const survey = {description: '', questions: [], response_count: 0};
    expect(lessonIssue(lesson({kind: 'survey', survey}))).toBe('no_questions');
  });

  it('publishes only a course with lessons, all ready', () => {
    expect(isPublishable(course([]))).toBe(false);
    expect(isPublishable(course([lesson({video: video('ready')})]))).toBe(true);
    const pending = course([lesson({video: video('ready')}), lesson({video: video('processing')})]);
    expect(isPublishable(pending)).toBe(false);
    expect(courseIssues(pending).map(item => item.issue)).toEqual(['processing']);
    expect(hasPendingWork(pending)).toBe(true);
    expect(hasPendingWork(course([lesson({video: video('failed')})]))).toBe(false);
  });
});
