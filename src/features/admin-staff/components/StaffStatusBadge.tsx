import {Badge} from '@astryxdesign/core/Badge';
import {AppIcon} from '@/shared/components';
import {STAFF_STATUS_STYLES} from '../config/staffStatus';
import type {StaffStatus} from '../model/types';

export function StaffStatusBadge({status}: {status: StaffStatus}) {
  const {icon, badge, label} = STAFF_STATUS_STYLES[status];
  return <Badge variant={badge} icon={<AppIcon icon={icon} size="xsm" />} label={label} />;
}
