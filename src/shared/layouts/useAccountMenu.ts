import {useCallback} from 'react';
import {ArrowLeftRight} from 'lucide-react';
import {paths} from '@/app/router/paths';
import {content} from '@/content/vi';
import {useAuth, usePermissions} from '@/features/auth';
import type {UserMenuProps} from '@/shared/components';

type Area = 'learner' | 'admin';

const AREAS = {
  learner: {changePassword: paths.changePassword, home: paths.home},
  admin: {changePassword: paths.admin.changePassword, home: paths.admin.groups},
} as const;

/**
 * Binds the signed-in user to <UserMenu> props for one app area; null while signed out.
 * Users who can use both areas (group admins are learners too) get a switch item.
 */
export function useAccountMenu(area: Area): UserMenuProps | null {
  const {user, logout} = useAuth();
  const {can} = usePermissions();
  const onLogout = useCallback(() => {
    void logout();
  }, [logout]);

  if (!user) return null;

  const other: Area = area === 'admin' ? 'learner' : 'admin';
  const canSwitch = can('learn') && can('admin.access');

  return {
    fullName: user.fullName,
    email: user.email,
    avatarUrl: user.avatarUrl ?? undefined,
    changePasswordHref: AREAS[area].changePassword,
    switchArea: canSwitch
      ? {
          label: other === 'admin' ? content.common.areas.toAdmin : content.common.areas.toLearning,
          href: AREAS[other].home,
          icon: ArrowLeftRight,
        }
      : undefined,
    onLogout,
  };
}
