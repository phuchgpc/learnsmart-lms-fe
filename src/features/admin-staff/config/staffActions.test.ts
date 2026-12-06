import {describe, expect, it} from 'vitest';
import type {StaffMember} from '../model/types';
import {availableStaffActions} from './staffActions';

const member = (status: StaffMember['status']): StaffMember => ({
  id: 'u',
  email: 'u@example.com',
  full_name: 'U',
  status,
  groups: [],
  course_group: {id: 'g', name: 'G'},
  last_login: null,
  created_at: '2026-11-20T03:00:00Z',
});

describe('staff actions follow the proposed API rules', () => {
  it('resends only to pending members and unlocks only locked ones', () => {
    expect(availableStaffActions(member('active'))).toEqual(['edit', 'rename', 'lock', 'remove']);
    expect(availableStaffActions(member('pending'))).toEqual([
      'edit',
      'rename',
      'resend',
      'lock',
      'remove',
    ]);
    expect(availableStaffActions(member('locked'), ['edit'])).toEqual([
      'rename',
      'unlock',
      'remove',
    ]);
  });
});
