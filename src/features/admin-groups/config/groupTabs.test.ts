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
  staffGroups: [],
  isStaff: false,
  createdAt: '2026-11-20T03:00:00Z',
};

const keys = (user: CurrentUser, rights: {isAdmin: boolean; isStaff: boolean}) => {
  const granted = getPermissions(user);
  return tabsFor(rights, permission => granted.has(permission)).map(tab => tab.key);
};

describe('group tabs by role in the group', () => {
  it('shows course staff the courses and learning paths tabs only', () => {
    const staff = {...base, staffGroups: [{id: 'g', name: 'G'}]};
    expect(keys(staff, {isAdmin: false, isStaff: true})).toEqual(['courses', 'learning-paths']);
  });

  it('shows the group admin every tab, certificates included', () => {
    const admin = {...base, roles: ['group_admin', 'learner'] as CurrentUser['roles']};
    expect(keys(admin, {isAdmin: true, isStaff: false})).toEqual([
      'overview',
      'learners',
      'courses',
      'learning-paths',
      'certificates',
      'surveys',
      'library',
    ]);
  });

  it('keeps a group admin who is only staff in another group to that group’s course tabs', () => {
    const both = {
      ...base,
      roles: ['group_admin', 'learner'] as CurrentUser['roles'],
      staffGroups: [{id: 'g2', name: 'G2'}],
    };
    expect(keys(both, {isAdmin: false, isStaff: true})).toEqual(['courses', 'learning-paths']);
  });
});
