import {useCallback} from 'react';
import {paths} from '@/app/router/paths';
import {adminRoles, useAuth} from '@/features/auth';
import {content} from '@/content/vi';
import type {UserMenuLink, UserMenuProps} from '@/shared/components';
import {learnerAccountLinks} from '@/shared/config/nav.learner';
import type {AppArea} from '@/shared/config/nav.areas';
import {useAreaNav} from './useAreaNav';

const CHANGE_PASSWORD = {
  learner: paths.changePassword,
  admin: paths.admin.changePassword,
} as const;

const LEARNER_LINKS: UserMenuLink[] = learnerAccountLinks.map(item => ({
  key: item.key,
  label: item.label,
  href: item.to,
  icon: item.icon,
}));

/**
 * Binds the signed-in user to <UserMenu> props for one app area; null while signed out.
 * For users who use both areas the menu leads with a switch to the other one — only the area
 * you are not in is listed. The learner area also lists learner pages (certificates).
 */
export function useAccountMenu(area: AppArea): UserMenuProps | null {
  const {user, logout} = useAuth();
  const otherArea = useAreaNav(area)?.find(item => !item.isSelected);
  const onLogout = useCallback(() => {
    void logout();
  }, [logout]);

  if (!user) return null;

  const switchArea: UserMenuLink[] = otherArea
    ? [{key: otherArea.key, label: otherArea.label, href: otherArea.to, icon: otherArea.icon}]
    : [];

  return {
    fullName: user.fullName,
    email: user.email,
    employeeCode: user.employeeCode,
    avatarUrl: user.avatarUrl ?? undefined,
    roles: adminRoles(user).map(role => content.common.roles[role]),
    changePasswordHref: CHANGE_PASSWORD[area],
    links: [...switchArea, ...(area === 'learner' ? LEARNER_LINKS : [])],
    onLogout,
  };
}
