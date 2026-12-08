import {describe, expect, it} from 'vitest';
import {canManageCourses, canManagePeople, getPermissions} from './permissions';
import type {CurrentUser} from './types';

const user = (overrides: Partial<CurrentUser>): CurrentUser => ({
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
  ...overrides,
});

describe('permissions', () => {
  it('keeps a plain learner out of the admin area', () => {
    const granted = getPermissions(user({}));
    expect(granted.has('learn')).toBe(true);
    expect(granted.has('admin.access')).toBe(false);
    expect(granted.has('courses.manage')).toBe(false);
  });

  it('gives the course admin the same screens as the group admin (both see everything)', () => {
    const granted = getPermissions(user({roles: ['course_admin', 'learner']}));
    for (const permission of ['admin.access', 'courses.manage', 'users.manage', 'library.view']) {
      expect(granted.has(permission as never)).toBe(true);
    }
  });

  it('gives group admins the group screens', () => {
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

  it('decides writes per group: people for the group admin, courses for the course admin', () => {
    expect(canManagePeople({isAdmin: true, isCourseAdmin: false})).toBe(true);
    expect(canManagePeople({isAdmin: false, isCourseAdmin: true})).toBe(false);
    expect(canManageCourses({isAdmin: false, isCourseAdmin: true})).toBe(true);
    expect(canManageCourses({isAdmin: true, isCourseAdmin: false})).toBe(false);
  });
});
