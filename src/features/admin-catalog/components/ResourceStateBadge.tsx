import {Badge} from '@astryxdesign/core/Badge';
import {AppIcon} from '@/shared/components';
import {RESOURCE_STATE_STYLES} from '../config/resources';
import type {ResourceState} from '../model/types';

/** Ready, still being encoded / validated, or failed. */
export function ResourceStateBadge({state}: {state: ResourceState}) {
  const {icon, badge, label} = RESOURCE_STATE_STYLES[state];
  return <Badge variant={badge} icon={<AppIcon icon={icon} size="xsm" />} label={label} />;
}
