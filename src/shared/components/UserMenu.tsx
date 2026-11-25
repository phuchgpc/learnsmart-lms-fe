import {Avatar} from '@astryxdesign/core/Avatar';
import {DropdownMenu} from '@astryxdesign/core/DropdownMenu';
import {KeyRound, LogOut} from 'lucide-react';
import {content} from '@/content/vi';
import {AppIcon} from './AppIcon';

export interface UserMenuProps {
  fullName: string;
  email: string;
  changePasswordHref: string;
  onLogout: () => void;
}

/** Account menu in the top bar: name + avatar trigger, change password, sign out. */
export function UserMenu({fullName, email, changePasswordHref, onLogout}: UserMenuProps) {
  const copy = content.auth.userMenu;
  return (
    <DropdownMenu
      alignment="end"
      button={{
        label: fullName,
        variant: 'ghost',
        icon: <Avatar name={fullName} size="xsm" tooltip={false} />,
      }}
      items={[
        {
          type: 'section',
          title: email,
          items: [
            {
              id: 'change-password',
              label: copy.changePassword,
              href: changePasswordHref,
              icon: <AppIcon icon={KeyRound} />,
            },
            {
              id: 'logout',
              label: copy.logout,
              icon: <AppIcon icon={LogOut} />,
              onClick: onLogout,
            },
          ],
        },
      ]}
    />
  );
}
