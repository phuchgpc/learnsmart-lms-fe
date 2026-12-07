import {Avatar} from '@astryxdesign/core/Avatar';
import {Badge} from '@astryxdesign/core/Badge';
import {
  DropdownMenu,
  DropdownMenuDivider,
  DropdownMenuGroup,
  DropdownMenuItem,
} from '@astryxdesign/core/DropdownMenu';
import {HStack} from '@astryxdesign/core/HStack';
import {KeyRound, LogOut, type LucideIcon} from 'lucide-react';
import {content} from '@/content/vi';
import {AppIcon} from './AppIcon';

export interface UserMenuLink {
  key: string;
  label: string;
  href: string;
  icon: LucideIcon;
}

export interface UserMenuProps {
  fullName: string;
  avatarUrl?: string;
  /** The user's admin roles, by name ("Quản trị viên lớp học"…); none for a plain learner. */
  roles?: readonly string[];
  /** The switch to the other app area (admin ↔ learning), for users who use both. */
  areaLink?: UserMenuLink;
  changePasswordHref: string;
  /** Pages listed before the account actions (profile, support…). */
  links?: UserMenuLink[];
  onLogout: () => void;
}

/**
 * Account menu in the top bar: avatar + name trigger, then — as one group — the admin roles
 * (one badge each, a user can hold several) with the switch to the other app area under them,
 * then page links, change password, sign out.
 */
export function UserMenu({
  fullName,
  avatarUrl,
  roles = [],
  areaLink,
  changePasswordHref,
  links = [],
  onLogout,
}: UserMenuProps) {
  const copy = content.auth.userMenu;
  const badges = roles.length > 0 && (
    <HStack as="ul" aria-label={copy.roles} gap={1} wrap="wrap">
      {roles.map(role => (
        <HStack as="li" key={role}>
          <Badge variant="neutral-soft" label={role} />
        </HStack>
      ))}
    </HStack>
  );
  const hasTopGroup = Boolean(badges || areaLink);

  return (
    <DropdownMenu
      alignment="end"
      button={{
        label: fullName,
        variant: 'ghost',
        icon: <Avatar name={fullName} src={avatarUrl} size="xsm" tooltip={false} />,
      }}
    >
      {hasTopGroup && (
        <DropdownMenuGroup title={badges || undefined}>
          {areaLink && (
            <DropdownMenuItem
              label={areaLink.label}
              href={areaLink.href}
              icon={<AppIcon icon={areaLink.icon} />}
            />
          )}
        </DropdownMenuGroup>
      )}
      {hasTopGroup && <DropdownMenuDivider />}
      {links.map(link => (
        <DropdownMenuItem
          key={link.key}
          label={link.label}
          href={link.href}
          icon={<AppIcon icon={link.icon} />}
        />
      ))}
      <DropdownMenuItem
        label={copy.changePassword}
        href={changePasswordHref}
        icon={<AppIcon icon={KeyRound} />}
      />
      <DropdownMenuItem label={copy.logout} icon={<AppIcon icon={LogOut} />} onClick={onLogout} />
    </DropdownMenu>
  );
}
