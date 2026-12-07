import {describe, expect, it} from 'vitest';
import {canManageCourses, getPermissions} from './permissions';
import type {CurrentUser} from './types';

const user = (overrides: Partial<CurrentUser>): CurrentUser => ({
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
  ...overrides,
});

describe('permissions', () => {
  it('keeps a plain learner out of the admin area', () => {
    const granted = getPermissions(user({}));
    expect(granted.has('learn')).toBe(true);
    expect(granted.has('admin.access')).toBe(false);
    expect(granted.has('courses.manage')).toBe(false);
  });

  it('lets course staff into the group-course screens only', () => {
    const granted = getPermissions(user({staffGroups: [{id: 'g1', name: 'Lớp A'}]}));
    expect(granted.has('admin.access')).toBe(true);
    expect(granted.has('courses.manage')).toBe(true);
    expect(granted.has('learn')).toBe(true);
    for (const forbidden of [
      'users.manage',
      'topics.manage',
      'library.view',
      'certificates.view',
    ]) {
      expect(granted.has(forbidden as never)).toBe(false);
    }
  });

  it('gives group admins everything staff have plus the group tools', () => {
    const granted = getPermissions(
      user({roles: ['group_admin', 'learner'], adminGroups: [{id: 'g1', name: 'Lớp A'}]}),
    );
    for (const permission of [
      'admin.access',
      'courses.manage',
      'users.manage',
      'topics.manage',
      'library.view',
      'certificates.view',
      'surveys.view',
    ]) {
      expect(granted.has(permission as never)).toBe(true);
    }
  });

  it('decides per group: admins and staff manage courses, plain members do not', () => {
    expect(canManageCourses({isAdmin: true, isStaff: false})).toBe(true);
    expect(canManageCourses({isAdmin: false, isStaff: true})).toBe(true);
    expect(canManageCourses({isAdmin: false, isStaff: false})).toBe(false);
  });
});
