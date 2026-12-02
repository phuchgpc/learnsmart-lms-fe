import {Award, Route} from 'lucide-react';
import {paths} from '@/app/router/paths';
import {features} from '@/config/features';
import {content} from '@/content/vi';
import type {NavItemConfig} from './navTypes';

const copy = content.learner.nav;

/** Learner top navigation (≤ 5 items, per TopNav guidance). */
export const learnerNav: NavItemConfig[] = [
  {key: 'dashboard', label: copy.dashboard, to: paths.home, icon: Route, match: 'exact'},
  ...(features.certificates
    ? [{key: 'certificates', label: copy.certificates, to: paths.certificates, icon: Award}]
    : []),
];
