import {describe, expect, it} from 'vitest';
import {staffPermissionsSchema, toPermissionValues, toStaffPermissions} from './schemas';
import type {StaffMember} from './types';

const member: StaffMember = {
  id: 'u-1',
  email: 'u@example.com',
  full_name: 'U',
  status: 'active',
  groups: [{id: 'g-a', name: 'Lớp A'}],
  courses: [],
  last_login: null,
  created_at: '2026-11-20T03:00:00Z',
};

describe('staff permission form', () => {
  it('ticks the modules the member has and sends nothing for unticked ones', () => {
    const values = toPermissionValues(member);
    expect(values).toEqual({modules: ['groups'], groupIds: ['g-a'], courseIds: []});
    expect(toStaffPermissions({...values, modules: ['courses'], courseIds: ['c-1']})).toEqual({
      group_ids: [],
      course_ids: ['c-1'],
    });
  });

  it('needs one module, and one item in each ticked module', () => {
    const issues = (values: Parameters<typeof staffPermissionsSchema.safeParse>[0]) =>
      staffPermissionsSchema.safeParse(values).error?.issues.map(issue => issue.path.join('.'));
    expect(issues({modules: [], groupIds: [], courseIds: []})).toEqual(['modules']);
    expect(issues({modules: ['groups', 'courses'], groupIds: [], courseIds: ['c-1']})).toEqual([
      'groupIds',
    ]);
    expect(issues({modules: ['courses'], groupIds: [], courseIds: ['c-1']})).toBeUndefined();
  });
});
