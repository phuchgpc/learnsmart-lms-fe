import {Badge} from '@astryxdesign/core/Badge';
import {AppIcon} from '@/shared/components';
import {LEARNER_STATUS_STYLES} from '../config/learnerStatus';
import type {LearnerStatus} from '../model/types';

export function LearnerStatusBadge({status}: {status: LearnerStatus}) {
  const {icon, badge, label} = LEARNER_STATUS_STYLES[status];
  return <Badge variant={badge} icon={<AppIcon icon={icon} size="xsm" />} label={label} />;
}
