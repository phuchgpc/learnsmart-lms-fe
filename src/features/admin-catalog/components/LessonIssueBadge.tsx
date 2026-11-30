import {Badge} from '@astryxdesign/core/Badge';
import {AppIcon} from '@/shared/components';
import {LESSON_ISSUE_STYLES} from '../config/lessonIssues';
import type {LessonIssue} from '../model/readiness';

/** Why a lesson is not ready yet (pending work, a failure, missing content). */
export function LessonIssueBadge({issue}: {issue: LessonIssue}) {
  const {icon, badge, label} = LESSON_ISSUE_STYLES[issue];
  return <Badge variant={badge} icon={<AppIcon icon={icon} size="xsm" />} label={label} />;
}
