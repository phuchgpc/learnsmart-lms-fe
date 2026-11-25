import {
  BookOpen,
  LayoutDashboard,
  Library,
  Route,
  ShieldCheck,
  Users,
  UsersRound,
} from 'lucide-react';
import {paths} from '@/app/router/paths';
import {content} from '@/content/vi';
import type {NavSectionConfig} from './navTypes';

const copy = content.admin.nav;

/** Admin side navigation; items are filtered by the permission matrix (SAD 5.7). */
export const adminNav: NavSectionConfig[] = [
  {
    key: 'overview',
    title: copy.sections.overview,
    items: [
      {
        key: 'dashboard',
        label: copy.dashboard,
        to: paths.admin.root,
        icon: LayoutDashboard,
        requires: 'dashboard.view',
        match: 'exact',
      },
    ],
  },
  {
    key: 'people',
    title: copy.sections.people,
    items: [
      {
        key: 'users',
        label: copy.users,
        to: paths.admin.users,
        icon: Users,
        requires: 'users.manage',
      },
      {
        key: 'groups',
        label: copy.groups,
        to: paths.admin.groups,
        icon: UsersRound,
        requires: 'groups.manage',
      },
    ],
  },
  {
    key: 'learning',
    title: copy.sections.learning,
    items: [
      {
        key: 'learning-paths',
        label: copy.learningPaths,
        to: paths.admin.learningPaths,
        icon: Route,
        requires: 'catalog.manage',
      },
      {
        key: 'courses',
        label: copy.courses,
        to: paths.admin.courses,
        icon: BookOpen,
        requires: 'catalog.manage',
      },
      {
        key: 'library',
        label: copy.library,
        to: paths.admin.library,
        icon: Library,
        requires: 'library.view',
      },
    ],
  },
  {
    key: 'system',
    title: copy.sections.system,
    items: [
      {
        key: 'staff',
        label: copy.staff,
        to: paths.admin.staff,
        icon: ShieldCheck,
        requires: 'staff.manage',
      },
    ],
  },
];
