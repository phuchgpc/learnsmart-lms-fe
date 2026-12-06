import {content} from '@/content/vi';
import {ProgressBadge, StatusBadge} from '@/shared/components';
import type {CourseSummary} from '../model/types';

export interface CourseStatusBadgesProps {
  course: Pick<CourseSummary, 'status' | 'percent' | 'estimated_minutes' | 'is_required'>;
}

/**
 * A course card's badges: its status, then — only while it is under way — a ring with the
 * percentage, then the estimated time. Not started (0%) and completed (100%) say it all with
 * the status alone.
 */
export function CourseStatusBadges({course}: CourseStatusBadgesProps) {
  return (
    <>
      <StatusBadge status={course.status} />
      {course.status === 'in_progress' && (
        <ProgressBadge value={course.percent} label={content.learner.course.progressShort} />
      )}
      {/* <CourseFlagBadges course={course} /> */}
      {/* {course.estimated_minutes != null && (
        <CourseDurationBadge minutes={course.estimated_minutes} />
      )} */}
    </>
  );
}
