import {paths} from '@/app/router/paths';
import {content} from '@/content/vi';
import type {Permission} from '@/features/auth';
import {canSeeGroup, type GroupRights} from '@/features/auth/model/permissions';

export interface GroupTabConfig {
  key: string;
  label: string;
  href: (groupId: string) => string;
  requires: Permission;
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
    isExact: true,
  },
  {
    key: 'learners',
    label: copy.learners,
    href: paths.admin.groupLearners,
    requires: 'users.manage',
  },
  {
    key: 'courses',
    label: copy.courses,
    href: paths.admin.groupCourses,
    requires: 'courses.manage',
  },
  {
    key: 'learning-paths',
    label: copy.learningPaths,
    href: paths.admin.groupLearningPaths,
    requires: 'paths.manage',
  },
  {
    key: 'certificates',
    label: copy.certificates,
    href: paths.admin.groupCertificates,
    requires: 'certificates.view',
  },
  {
    key: 'surveys',
    label: copy.surveys,
    href: paths.admin.groupSurveys,
    requires: 'surveys.view',
  },
  {
    key: 'library',
    label: copy.library,
    href: paths.admin.groupLibrary,
    requires: 'library.view',
  },
];

/**
 * Tabs the user may open in this group. Both admins see every tab; what each may change is
 * decided inside the pages (`canManagePeople` / `canManageCourses`).
 */
export function tabsFor(rights: GroupRights, can: (permission: Permission) => boolean) {
  return GROUP_TABS.filter(tab => can(tab.requires) && canSeeGroup(rights));
}
