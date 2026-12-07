import {TopNavItem} from '@astryxdesign/core/TopNav';
import {AppIcon} from '@/shared/components';
import type {NavItemState} from '@/shared/hooks/useNav';

/** Nav items as top-bar links (icon + label, current one selected). */
export function TopNavLinks({items}: {items: readonly NavItemState[]}) {
  return items.map(item => (
    <TopNavItem
      key={item.key}
      label={item.label}
      href={item.to}
      isSelected={item.isSelected}
      icon={<AppIcon icon={item.icon} />}
    />
  ));
}
