import {Icon, type IconProps} from '@astryxdesign/core/Icon';
import type {LucideIcon} from 'lucide-react';

export type AppIconProps = Omit<IconProps, 'icon'> & {
  /** Any lucide-react icon. */
  icon: LucideIcon;
};

/**
 * The only way the app renders an icon: a lucide-react glyph through Astryx's Icon
 * (theme sizing, color tokens, a11y). Decorative by default; pass `label` when the
 * icon carries meaning on its own (no adjacent text).
 */
export function AppIcon({icon, ...props}: AppIconProps) {
  return <Icon icon={icon} {...props} />;
}
