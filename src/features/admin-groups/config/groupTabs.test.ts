import {describe, expect, it} from 'vitest';
import {getPermissions} from '@/features/auth/model/permissions';
import type {CurrentUser} from '@/features/auth/model/types';
import {tabsFor} from './groupTabs';

const base: CurrentUser = {
  id: 'u',
  email: 'u@example.com',
  fullName: 'U',
  employeeCode: null,
  avatarUrl: null,
  roles: ['learner'],
  adminGroups: [],
  courseAdminGroups: [],
  isStaff: false,
  createdAt: '2026-11-20T03:00:00Z',
};

const ALL = [
  'overview',
  'learners',
  'courses',
  'learning-paths',
  'certificates',
  'surveys',
  'library',
];

const keys = (user: CurrentUser, rights: {isAdmin: boolean; isCourseAdmin: boolean}) => {
  const granted = getPermissions(user);
  return tabsFor(rights, permission => granted.has(permission)).map(tab => tab.key);
};

describe('group tabs by role in the group', () => {
  it('shows the group admin every tab', () => {
    const admin = {...base, roles: ['group_admin', 'learner'] as CurrentUser['roles']};
    expect(keys(admin, {isAdmin: true, isCourseAdmin: false})).toEqual(ALL);
  });

  it('shows the course admin every tab too (sees everything)', () => {
    const courseAdmin = {...base, roles: ['course_admin', 'learner'] as CurrentUser['roles']};
    expect(keys(courseAdmin, {isAdmin: false, isCourseAdmin: true})).toEqual(ALL);
  });

  it('shows nothing in a group where the user holds neither role', () => {
    const admin = {...base, roles: ['group_admin', 'learner'] as CurrentUser['roles']};
    expect(keys(admin, {isAdmin: false, isCourseAdmin: false})).toEqual([]);
  });
});
