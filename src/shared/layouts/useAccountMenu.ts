import {useCallback} from 'react';
import {useAuth} from '@/features/auth';
import type {UserMenuProps} from '@/shared/components';

/** Binds the signed-in user to <UserMenu> props; null while signed out. */
export function useAccountMenu(changePasswordHref: string): UserMenuProps | null {
  const {user, logout} = useAuth();
  const onLogout = useCallback(() => {
    void logout();
  }, [logout]);

  if (!user) return null;
  return {fullName: user.fullName, email: user.email, changePasswordHref, onLogout};
}
