import {describe, expect, it} from 'vitest';
import {staffPermissionsSchema, toPermissionValues, toStaffPermissions} from './schemas';
import type {StaffMember} from './types';

const member: StaffMember = {
  id: 'u-1',
  email: 'u@example.com',
  full_name: 'U',
  status: 'active',
  groups: [{id: 'g-a', name: 'Lớp A'}],
  course_group: null,
  last_login: null,
  created_at: '2026-11-20T03:00:00Z',
};

describe('staff permission form', () => {
  it('ticks the modules the member has and sends nothing for unticked ones', () => {
    const values = toPermissionValues(member);
    expect(values).toEqual({modules: ['groups'], groupIds: ['g-a'], courseGroupId: ''});
    expect(toStaffPermissions({...values, modules: ['courses'], courseGroupId: 'g-b'})).toEqual({
      group_ids: [],
      course_group_id: 'g-b',
    });
  });

  it('reads the one group a course admin holds', () => {
    const courseAdmin: StaffMember = {
      ...member,
      groups: [],
      course_group: {id: 'g-b', name: 'Lớp B'},
    };
    expect(toPermissionValues(courseAdmin)).toEqual({
      modules: ['courses'],
      groupIds: [],
      courseGroupId: 'g-b',
    });
  });

  it('needs one module, and one item in each ticked module', () => {
    const issues = (values: Parameters<typeof staffPermissionsSchema.safeParse>[0]) =>
      staffPermissionsSchema.safeParse(values).error?.issues.map(issue => issue.path.join('.'));
    expect(issues({modules: [], groupIds: [], courseGroupId: ''})).toEqual(['modules']);
    expect(issues({modules: ['groups', 'courses'], groupIds: [], courseGroupId: 'g-b'})).toEqual([
      'groupIds',
    ]);
    expect(issues({modules: ['courses'], groupIds: [], courseGroupId: ''})).toEqual([
      'courseGroupId',
    ]);
    expect(issues({modules: ['courses'], groupIds: [], courseGroupId: 'g-b'})).toBeUndefined();
  });
});
