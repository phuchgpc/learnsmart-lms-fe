import {paths} from '@/app/router/paths';
import {content} from '@/content/vi';
import type {Permission} from '@/features/auth';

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
  {key: 'courses', label: copy.courses, href: paths.admin.groupCourses, requires: 'topics.manage'},
  {
    key: 'surveys',
    label: copy.surveys,
    href: paths.admin.groupSurveys,
    requires: 'surveys.view',
  },
  {key: 'library', label: copy.library, href: paths.admin.groupLibrary, requires: 'library.view'},
];
