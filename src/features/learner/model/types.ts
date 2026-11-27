import type {LearningStatus} from '@/shared/model/learningStatus';

/** Learner API types (integration doc §7). `status` / `percent` = the learner's own progress. */
export interface CourseSummary {
  id: string;
  title: string;
  description: string;
  thumbnail_url: string | null;
  status: LearningStatus;
  percent: number;
}

export type LessonKind = 'scorm' | 'video' | 'survey';

export interface LessonSummary {
  id: string;
  title: string;
  kind: LessonKind;
  order: number;
  status: LearningStatus;
}

export interface CourseModule {
  id: string;
  title: string;
  order: number;
  lessons: LessonSummary[];
}

export interface CourseDetail extends CourseSummary {
  modules: CourseModule[];
}

export interface LearningPath {
  id: string;
  title: string;
  description: string;
  cover_url: string | null;
  /** Only the courses assigned to this learner, in path order. */
  courses: CourseSummary[];
}

export interface CourseListParams {
  group?: string;
  topic?: string;
  /** Matches the title. */
  search?: string;
  page?: number;
  pageSize?: number;
}
