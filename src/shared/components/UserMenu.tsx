import {Avatar} from '@astryxdesign/core/Avatar';
import {Badge} from '@astryxdesign/core/Badge';
import {DropdownMenu, type DropdownMenuItemData} from '@astryxdesign/core/DropdownMenu';
import {HStack} from '@astryxdesign/core/HStack';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {KeyRound, LogOut, type LucideIcon} from 'lucide-react';
import {content} from '@/content/vi';
import {learnerContact} from '@/shared/utils/learnerContact';
import {AppIcon} from './AppIcon';

export interface UserMenuLink {
  key: string;
  label: string;
  href: string;
  icon: LucideIcon;
}

export interface UserMenuProps {
  fullName: string;
  email: string;
  /** The person's ID at their company, shown with the email when they have one. */
  employeeCode?: string | null;
  avatarUrl?: string;
  /** The user's admin roles, by name ("Quản trị viên lớp học"…); none for a plain learner. */
  roles?: readonly string[];
  changePasswordHref: string;
  /** Pages listed before the account actions (certificates, the other app area…). */
  links?: UserMenuLink[];
  onLogout: () => void;
}

/**
 * Account menu in the top bar: avatar + name trigger, then email (and employee code) and admin
 * roles (one badge each, a user can hold several), page links, change password, sign out.
 */
export function UserMenu({
  fullName,
  email,
  employeeCode,
  avatarUrl,
  roles = [],
  changePasswordHref,
  links = [],
  onLogout,
}: UserMenuProps) {
  const copy = content.auth.userMenu;

  const items: DropdownMenuItemData[] = [
    ...links.map(link => ({
      id: link.key,
      label: link.label,
      href: link.href,
      icon: <AppIcon icon={link.icon} />,
    })),
    {
      id: 'change-password',
      label: copy.changePassword,
      href: changePasswordHref,
      icon: <AppIcon icon={KeyRound} />,
    },
    {id: 'logout', label: copy.logout, icon: <AppIcon icon={LogOut} />, onClick: onLogout},
  ];

  const hasRoles = roles.length > 0;
  const contact = learnerContact({email, employee_code: employeeCode});

  return (
    <DropdownMenu
      alignment="end"
      button={{
        label: fullName,
        variant: 'ghost',
        icon: <Avatar name={fullName} src={avatarUrl} size="xsm" tooltip={false} />,
      }}
      header={
        hasRoles ? (
          <VStack gap={2} padding={3}>
            <Text type="supporting" color="secondary">
              {contact}
            </Text>
            <HStack as="ul" aria-label={copy.roles} gap={1} wrap="wrap">
              {roles.map(role => (
                <HStack as="li" key={role}>
                  <Badge variant="neutral-soft" label={role} />
                </HStack>
              ))}
            </HStack>
          </VStack>
        ) : undefined
      }
      items={[{type: 'section', title: hasRoles ? undefined : contact, items}]}
    />
  );
}
