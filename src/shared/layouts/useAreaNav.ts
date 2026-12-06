import {useMemo} from 'react';
import {adminHomePathFor} from '@/app/router/homePath';
import {useAuth, usePermissions} from '@/features/auth';
import {areaNav, type AppArea} from '@/shared/config/nav.areas';
import type {NavItemState} from '@/shared/hooks/useNav';

/**
 * Links to both app areas, the current one selected — only for users who use both
 * (learn + admin access); null for everyone else.
 */
export function useAreaNav(current: AppArea): NavItemState[] | null {
  const {user} = useAuth();
  const {can} = usePermissions();
  const adminHome = user && can('learn') && can('admin.access') ? adminHomePathFor(user) : null;
  return useMemo(
    () =>
      adminHome
        ? areaNav(adminHome).map(item => ({...item, isSelected: item.area === current}))
        : null,
    [adminHome, current],
  );
}
