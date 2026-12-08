import {createSeed} from './data/seed';
import type {UserRole} from '@/features/auth/model/types';
import type {GroupRecord, MockDatabase, UserRecord} from './data/records';

/**
 * The mock backend's data. Lives in memory and is saved to sessionStorage after each change,
 * so edits survive a reload of the tab. `resetDb()` (or `__mock.reset()` in the console)
 * restores the seed.
 */
/** Bump when the seed changes so open tabs drop stale saved data. */
const STORAGE_KEY = 'learnsmart.mock-db.v20';

function storage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.sessionStorage;
  } catch {
    return null;
  }
}

function load(): MockDatabase {
  try {
    const saved = storage()?.getItem(STORAGE_KEY);
    if (saved) return JSON.parse(saved) as MockDatabase;
  } catch {
    // corrupted or blocked: start from the seed
  }
  return createSeed();
}

export const db: MockDatabase = load();

/** Persist after a mutation. Object URLs (uploads) do not survive a reload, so they are dropped. */
export function commit(): void {
  try {
    const snapshot = JSON.stringify(db, (key, value: unknown) =>
      (key === 'blob_url' || key.endsWith('_url')) &&
      typeof value === 'string' &&
      value.startsWith('blob:')
        ? null
        : value,
    );
    storage()?.setItem(STORAGE_KEY, snapshot);
  } catch {
    // quota exceeded: keep in memory only
  }
}

export function resetDb(): void {
  Object.assign(db, createSeed());
  storage()?.removeItem(STORAGE_KEY);
}

/* Queries --------------------------------------------------------------------- */

export function findUser(userId: string): UserRecord | undefined {
  return db.users.find(user => user.id === userId);
}

export function findUserByEmail(email: string): UserRecord | undefined {
  const normalized = email.trim().toLowerCase();
  return db.users.find(user => user.email === normalized);
}

export function findGroup(groupId: string): GroupRecord | undefined {
  return db.groups.find(group => group.id === groupId);
}

export function membership(groupId: string, userId: string) {
  return db.memberships.find(m => m.group_id === groupId && m.user_id === userId);
}

export function isGroupAdminOf(group: GroupRecord, userId: string): boolean {
  return group.admin_id === userId;
}

/** The group's course admin (manages its courses). */
export function isCourseAdminOf(group: GroupRecord, userId: string): boolean {
  return group.course_admin_id === userId;
}

/** Either admin of the group or an active (not blocked) member. */
export function canSeeGroup(group: GroupRecord, userId: string): boolean {
  if (isGroupAdminOf(group, userId) || isCourseAdminOf(group, userId)) return true;
  const m = membership(group.id, userId);
  return Boolean(m && !m.blocked);
}

/** SPA roles (integration doc §6.1 + proposed `course_admin`, `master_admin`). */
export function rolesOf(user: UserRecord): UserRole[] {
  if (user.is_staff) return [];
  const roles: UserRole[] = [];
  if (user.is_master_admin) roles.push('master_admin');
  const isAdmin = db.groups.some(group => group.admin_id === user.id);
  if (isAdmin) roles.push('group_admin');
  // A course admin of a group (real backend), or of single courses (mock-only catalog).
  const isCourseAdmin =
    db.groups.some(group => group.course_admin_id === user.id) ||
    db.courseAdmins.some(row => row.user_id === user.id);
  if (isCourseAdmin) roles.push('course_admin');
  if (isAdmin || db.memberships.some(m => m.user_id === user.id)) roles.push('learner');
  return roles;
}

/** Seats count learners (the group admin does not take a seat). */
export function seatsUsed(group: GroupRecord): number {
  return db.memberships.filter(m => m.group_id === group.id && m.user_id !== group.admin_id).length;
}

/** Groups where the user is an active member or the admin — the source of their courses. */
export function activeGroupIds(userId: string): string[] {
  return db.groups.filter(group => canSeeGroup(group, userId)).map(group => group.id);
}

export function newId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID()}`;
}
