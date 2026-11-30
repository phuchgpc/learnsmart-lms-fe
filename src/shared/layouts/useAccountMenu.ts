import {useCallback} from 'react';
import {ArrowLeftRight} from 'lucide-react';
import {adminHomePathFor} from '@/app/router/homePath';
import {paths} from '@/app/router/paths';
import {content} from '@/content/vi';
import {useAuth, usePermissions} from '@/features/auth';
import type {UserMenuProps} from '@/shared/components';

type Area = 'learner' | 'admin';

const CHANGE_PASSWORD = {
  learner: paths.changePassword,
  admin: paths.admin.changePassword,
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
  const otherHome = other === 'admin' ? adminHomePathFor(user) : paths.home;
  const canSwitch = can('learn') && can('admin.access') && otherHome !== null;

  return {
    fullName: user.fullName,
    email: user.email,
    avatarUrl: user.avatarUrl ?? undefined,
    changePasswordHref: CHANGE_PASSWORD[area],
    switchArea:
      canSwitch && otherHome
        ? {
            label:
              other === 'admin' ? content.common.areas.toAdmin : content.common.areas.toLearning,
            href: otherHome,
            icon: ArrowLeftRight,
          }
        : undefined,
    onLogout,
  };
}
