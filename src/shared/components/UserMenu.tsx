import {Avatar} from '@astryxdesign/core/Avatar';
import {DropdownMenu, type DropdownMenuItemData} from '@astryxdesign/core/DropdownMenu';
import {KeyRound, LogOut, type LucideIcon} from 'lucide-react';
import {content} from '@/content/vi';
import {AppIcon} from './AppIcon';

export interface UserMenuProps {
  fullName: string;
  email: string;
  avatarUrl?: string;
  changePasswordHref: string;
  /** Link to the other app area, for users who have both. */
  switchArea?: {label: string; href: string; icon: LucideIcon};
  onLogout: () => void;
}

/** Account menu in the top bar: avatar + name trigger, area switch, change password, sign out. */
export function UserMenu({
  fullName,
  email,
  avatarUrl,
  changePasswordHref,
  switchArea,
  onLogout,
}: UserMenuProps) {
  const copy = content.auth.userMenu;

  const items: DropdownMenuItemData[] = [
    ...(switchArea
      ? [
          {
            id: 'switch-area',
            label: switchArea.label,
            href: switchArea.href,
            icon: <AppIcon icon={switchArea.icon} />,
          },
        ]
      : []),
    {
      id: 'change-password',
      label: copy.changePassword,
      href: changePasswordHref,
      icon: <AppIcon icon={KeyRound} />,
    },
    {id: 'logout', label: copy.logout, icon: <AppIcon icon={LogOut} />, onClick: onLogout},
  ];

  return (
    <DropdownMenu
      alignment="end"
      button={{
        label: fullName,
        variant: 'ghost',
        icon: <Avatar name={fullName} src={avatarUrl} size="xsm" tooltip={false} />,
      }}
      items={[{type: 'section', title: email, items}]}
    />
  );
}
