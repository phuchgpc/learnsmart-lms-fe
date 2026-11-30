import {Badge} from '@astryxdesign/core/Badge';
import {AppIcon} from '@/shared/components';
import {TEMPLATE_KIND_STYLES} from '../config/templateOptions';

/** The course's own template, or the system's default one. */
export function TemplateKindBadge({isDefault}: {isDefault: boolean}) {
  const {icon, badge, label} = TEMPLATE_KIND_STYLES[isDefault ? 'default' : 'custom'];
  return <Badge variant={badge} icon={<AppIcon icon={icon} size="xsm" />} label={label} />;
}
