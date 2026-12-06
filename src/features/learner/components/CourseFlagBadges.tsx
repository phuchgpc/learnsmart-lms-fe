import {Badge} from '@astryxdesign/core/Badge';
import {FlagTriangleRight, ListOrdered} from 'lucide-react';
import {content} from '@/content/vi';
import {AppIcon} from '@/shared/components';
import type {CourseSummary} from '../model/types';

/** "Khoá học bắt buộc": the course must be completed (icon + text, never color alone). */
export function CourseRequiredBadge() {
  return (
    <Badge
      icon={<AppIcon icon={FlagTriangleRight} size="xsm" />}
      label={content.learner.course.required}
    />
  );
}

/** "Học theo thứ tự": lessons open one after another. */
export function CourseSequentialBadge() {
  return (
    <Badge
      variant="neutral-soft"
      icon={<AppIcon icon={ListOrdered} size="xsm" />}
      label={content.learner.course.sequential}
    />
  );
}

/** The course's flags as badges; nothing for an optional course taken in free order. */
export function CourseFlagBadges({course}: {course: Pick<CourseSummary, 'is_required'>}) {
  return course.is_required ? <CourseRequiredBadge /> : null;
}
