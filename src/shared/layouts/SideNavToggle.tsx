import {useAppShellMobile} from '@astryxdesign/core/AppShell';
import {IconButton} from '@astryxdesign/core/IconButton';
import {Menu} from 'lucide-react';
import {content} from '@/content/vi';
import {AppIcon} from '@/shared/components/AppIcon';

export interface SideNavToggleProps {
  isCollapsed: boolean;
  onCollapsedChange: (isCollapsed: boolean) => void;
}

/**
 * Hamburger in the top bar that folds the side navigation to its icon rail and back.
 * Below AppShell's mobile breakpoint the side nav is a drawer with its own toggle, so this
 * renders nothing there.
 */
export function SideNavToggle({isCollapsed, onCollapsedChange}: SideNavToggleProps) {
  const {isMobile} = useAppShellMobile();
  if (isMobile) return null;

  const label = isCollapsed ? content.common.sideNav.expand : content.common.sideNav.collapse;
  return (
    <IconButton
      variant="ghost"
      label={label}
      tooltip={label}
      icon={<AppIcon icon={Menu} />}
      onClick={() => onCollapsedChange(!isCollapsed)}
    />
  );
}
