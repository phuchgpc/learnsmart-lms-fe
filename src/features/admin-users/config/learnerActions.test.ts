import {describe, expect, it} from 'vitest';
import type {GroupLearner} from '../model/types';
import {availableActions} from './learnerActions';

const learner = (overrides: Partial<GroupLearner>): GroupLearner => ({
  id: 'u',
  email: 'u@example.com',
  full_name: 'U',
  status: 'active',
  is_group_admin: false,
  is_course_admin: false,
  last_login: null,
  joined_at: '2026-11-20T03:00:00Z',
  ...overrides,
});

describe('learner row actions follow the backend rules (§8.2)', () => {
  it('offers resend only to pending learners and unblock only to blocked ones', () => {
    expect(availableActions(learner({status: 'active'}))).toEqual(['edit', 'block', 'remove']);
    expect(availableActions(learner({status: 'pending'}))).toEqual([
      'edit',
      'resend',
      'block',
      'remove',
    ]);
    expect(availableActions(learner({status: 'blocked'}))).toEqual(['edit', 'unblock', 'remove']);
  });

  it('offers nothing on the rows of the group admin or the course admin', () => {
    expect(availableActions(learner({is_group_admin: true}))).toEqual([]);
    expect(availableActions(learner({is_course_admin: true}))).toEqual([]);
  });
});
