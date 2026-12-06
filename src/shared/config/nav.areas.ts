import {BookBookmark, ShieldUser} from 'lucide-react';
import {paths} from '@/app/router/paths';
import {content} from '@/content/vi';
import type {NavItemConfig} from './navTypes';

export type AppArea = 'learner' | 'admin';

export interface AreaNavItem extends NavItemConfig {
  area: AppArea;
}

const copy = content.common.areas;

/**
 * The two app areas, centered in the top bar of both, for users who use both (group admins
 * are learners too). The current area is the selected one.
 */
export const areaNav = (adminHome: string): AreaNavItem[] => [
  {key: 'learner', area: 'learner', label: copy.toLearning, to: paths.home, icon: BookBookmark},
  {key: 'admin', area: 'admin', label: copy.toAdmin, to: adminHome, icon: ShieldUser},
];
