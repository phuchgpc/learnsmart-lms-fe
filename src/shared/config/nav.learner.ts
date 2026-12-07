import {ArrowLeft, LifeBuoy, Shapes, UserRound} from 'lucide-react';
import {paths} from '@/app/router/paths';
import {content} from '@/content/vi';
import type {NavItemConfig} from './navTypes';

const copy = content.learner.nav;

/**
 * Learner top navigation (≤ 5 items, per TopNav guidance). Users who also administer see
 * the two areas instead (nav.areas.ts).
 */
export const learnerNav: NavItemConfig[] = [
  {key: 'dashboard', label: copy.dashboard, to: paths.home, icon: Shapes, match: 'exact'},
];

/** Learner pages in the account menu (avatar dropdown); certificates live in the profile. */
export const learnerAccountLinks: NavItemConfig[] = [
  {key: 'profile', label: copy.profile, to: paths.profile, icon: UserRound},
  {key: 'support', label: copy.support, to: paths.support, icon: LifeBuoy},
];

/**
 * The only top-bar link on a focused page (a lesson): back to where it came from. It replaces
 * the area / main navigation there.
 */
export const backNav = (to: string): NavItemConfig[] => [
  {key: 'back', label: content.common.actions.back, to, icon: ArrowLeft, match: 'exact'},
];
