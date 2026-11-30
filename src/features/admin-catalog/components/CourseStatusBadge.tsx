import {Badge} from '@astryxdesign/core/Badge';
import {AppIcon} from '@/shared/components';
import {COURSE_STATUS_STYLES} from '../config/courseStatus';
import type {CourseStatus} from '../model/types';

export function CourseStatusBadge({status}: {status: CourseStatus}) {
  const {icon, badge, label} = COURSE_STATUS_STYLES[status];
  return <Badge variant={badge} icon={<AppIcon icon={icon} size="xsm" />} label={label} />;
}
