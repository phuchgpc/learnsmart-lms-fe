import {
  Award,
  BookOpen,
  LayoutDashboard,
  LayoutGrid,
  Library,
  Route,
  ShieldCheck,
  UsersRound,
} from 'lucide-react';
import {paths} from '@/app/router/paths';
import {content} from '@/content/vi';
import type {NavSectionConfig} from './navTypes';

const copy = content.admin.nav;

/** Admin side navigation (data). Items are filtered by the permission matrix. */
export const adminNavOverview: NavSectionConfig = {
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
    {
      key: 'groups',
      label: copy.allGroups,
      to: paths.admin.groups,
      icon: LayoutGrid,
      requires: 'groups.manage',
      match: 'exact',
    },
  ],
};

/** One item per group the user administers; stays selected on the group's tabs. */
export function adminNavGroups(groups: readonly {id: string; name: string}[]): NavSectionConfig {
  return {
    key: 'groups',
    title: copy.sections.groups,
    items: groups.map(group => ({
      key: `group-${group.id}`,
      label: group.name,
      to: paths.admin.group(group.id),
      icon: UsersRound,
      requires: 'groups.manage',
    })),
  };
}

/** Course admin and master admin areas (proposed roles `course_admin`, `master_admin`). */
export const adminNavCatalog: NavSectionConfig[] = [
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
        key: 'resources',
        label: copy.resources,
        to: paths.admin.resources,
        icon: Library,
        requires: 'content.upload',
      },
      {
        key: 'certificates',
        label: copy.certificates,
        to: paths.admin.certificates,
        icon: Award,
        requires: 'certificates.manage',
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
