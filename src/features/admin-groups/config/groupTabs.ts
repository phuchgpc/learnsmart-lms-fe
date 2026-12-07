import {paths} from '@/app/router/paths';
import {content} from '@/content/vi';
import type {Permission} from '@/features/auth';
import {canManageCourses, type GroupRights} from '@/features/auth/model/permissions';

export interface GroupTabConfig {
  key: string;
  label: string;
  href: (groupId: string) => string;
  requires: Permission;
  /** `admin`: group admins only; `staff`: group admins and course staff. */
  scope: 'admin' | 'staff';
  /** Selected only on its own URL (overview), not on sub-pages. */
  isExact?: boolean;
}

const copy = content.admin.group.tabs;

/** Tabs of a group's management area, as data. */
export const GROUP_TABS: readonly GroupTabConfig[] = [
  {
    key: 'overview',
    label: copy.overview,
    href: paths.admin.group,
    requires: 'groups.manage',
    scope: 'admin',
    isExact: true,
  },
  {
    key: 'learners',
    label: copy.learners,
    href: paths.admin.groupLearners,
    requires: 'users.manage',
    scope: 'admin',
  },
  {
    key: 'courses',
    label: copy.courses,
    href: paths.admin.groupCourses,
    requires: 'courses.manage',
    scope: 'staff',
  },
  {
    key: 'learning-paths',
    label: copy.learningPaths,
    href: paths.admin.groupLearningPaths,
    requires: 'paths.manage',
    scope: 'staff',
  },
  {
    key: 'certificates',
    label: copy.certificates,
    href: paths.admin.groupCertificates,
    requires: 'certificates.view',
    scope: 'admin',
  },
  {
    key: 'surveys',
    label: copy.surveys,
    href: paths.admin.groupSurveys,
    requires: 'surveys.view',
    scope: 'admin',
  },
  {
    key: 'library',
    label: copy.library,
    href: paths.admin.groupLibrary,
    requires: 'library.view',
    scope: 'admin',
  },
];

/** Tabs the user may open in this group, by what they are in it (admin / course staff). */
export function tabsFor(rights: GroupRights, can: (permission: Permission) => boolean) {
  return GROUP_TABS.filter(
    tab => can(tab.requires) && (tab.scope === 'staff' ? canManageCourses(rights) : rights.isAdmin),
  );
}
