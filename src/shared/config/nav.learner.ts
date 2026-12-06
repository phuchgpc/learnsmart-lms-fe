import {ArrowLeft, Award, Shapes} from 'lucide-react';
import {paths} from '@/app/router/paths';
import {features} from '@/config/features';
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

/** Learner pages in the account menu (avatar dropdown). Certificates only once the API exists. */
export const learnerAccountLinks: NavItemConfig[] = [
  ...(features.certificates
    ? [{key: 'certificates', label: copy.certificates, to: paths.certificates, icon: Award}]
    : []),
];

/**
 * The only top-bar link on a focused page (a lesson): back to where it came from. It replaces
 * the area / main navigation there.
 */
export const backNav = (to: string): NavItemConfig[] => [
  {key: 'back', label: content.common.actions.back, to, icon: ArrowLeft, match: 'exact'},
];
