import {useMemo} from 'react';
import {matchPath, useLocation} from 'react-router';
import {usePermissions} from '@/features/auth';
import type {NavItemConfig, NavSectionConfig} from '@/shared/config/navTypes';

export interface NavItemState extends NavItemConfig {
  isSelected: boolean;
}

export interface NavSectionState extends Omit<NavSectionConfig, 'items'> {
  items: NavItemState[];
}

function isItemSelected(item: NavItemConfig, pathname: string): boolean {
  return matchPath({path: item.to, end: item.match === 'exact'}, pathname) !== null;
}

/** Nav items the user may see, with the current page marked. */
export function useNavItems(items: readonly NavItemConfig[]): NavItemState[] {
  const {pathname} = useLocation();
  const {can} = usePermissions();
  return useMemo(
    () =>
      items
        .filter(item => can(item.requires))
        .map(item => ({...item, isSelected: isItemSelected(item, pathname)})),
    [items, pathname, can],
  );
}

/** Same as useNavItems for sectioned navs; sections left empty are dropped. */
export function useNavSections(sections: readonly NavSectionConfig[]): NavSectionState[] {
  const {pathname} = useLocation();
  const {can} = usePermissions();
  return useMemo(
    () =>
      sections
        .map(section => ({
          ...section,
          items: section.items
            .filter(item => can(item.requires))
            .map(item => ({...item, isSelected: isItemSelected(item, pathname)})),
        }))
        .filter(section => section.items.length > 0),
    [sections, pathname, can],
  );
}
