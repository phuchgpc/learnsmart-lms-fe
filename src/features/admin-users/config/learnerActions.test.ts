import {describe, expect, it} from 'vitest';
import type {GroupLearner} from '../model/types';
import {availableActions} from './learnerActions';

const learner = (overrides: Partial<GroupLearner>): GroupLearner => ({
  id: 'u',
  email: 'u@example.com',
  full_name: 'U',
  status: 'active',
  is_group_admin: false,
  is_staff: false,
  last_login: null,
  joined_at: '2026-11-20T03:00:00Z',
  ...overrides,
});

describe('learner row actions follow the backend rules (§8.2)', () => {
  it('offers resend only to pending learners and unblock only to blocked ones', () => {
    expect(availableActions(learner({status: 'active'}))).toEqual([
      'rename',
      'makeStaff',
      'block',
      'remove',
    ]);
    expect(availableActions(learner({status: 'pending'}))).toEqual([
      'rename',
      'resend',
      'makeStaff',
      'block',
      'remove',
    ]);
    expect(availableActions(learner({status: 'blocked'}))).toEqual(['rename', 'unblock', 'remove']);
  });

  it('offers course staff on/off, never to blocked members', () => {
    expect(availableActions(learner({is_staff: true}))).toEqual([
      'rename',
      'removeStaff',
      'block',
      'remove',
    ]);
    expect(availableActions(learner({status: 'blocked'}))).not.toContain('makeStaff');
    expect(availableActions(learner({status: 'blocked', is_staff: true}))).toContain('removeStaff');
  });

  it('offers nothing on the group admin row', () => {
    expect(availableActions(learner({is_group_admin: true}))).toEqual([]);
  });
});
