import type {PageParams} from '@/lib/api/pagination';

/**
 * Staff and module permissions (proposed API: docs/staff-api-de-xuat.md). Master admin only.
 * A staff member's rights are scoped per module: "groups" = admin of those groups (one admin
 * per group), "courses" = course admin of one group (one course admin per group, and a course
 * admin has just that one group).
 * Row types are `type` aliases: Astryx Table rows need an index signature.
 */

/** locked = account locked by an admin; pending = invited, no password yet. */
export type StaffStatus = 'active' | 'pending' | 'locked';

export const STAFF_MODULES = ['groups', 'courses'] as const;

export type StaffModule = (typeof STAFF_MODULES)[number];

export type StaffMember = {
  /** The user id. */
  id: string;
  email: string;
  full_name: string;
  status: StaffStatus;
  /** Groups this staff member administers (module "groups"), by name. */
  groups: {id: string; name: string}[];
  /** The group this staff member is course admin of (module "courses"), if any. */
  course_group: {id: string; name: string} | null;
  last_login: string | null;
  /** When the account joined the staff list. */
  created_at: string;
};

export type StaffListParams = PageParams & {
  /** Name or email, accent-insensitive. */
  search?: string;
  status?: StaffStatus;
  module?: StaffModule;
};

/** Replaces every right of the staff member (PUT). */
export type StaffPermissions = {
  group_ids: string[];
  /** The group they are course admin of; null = none. */
  course_group_id: string | null;
};

export type NewStaffMember = StaffPermissions & {
  email: string;
  full_name: string;
};

/** Everything a master admin can hand out, with each group's current admins. */
export type StaffScopeOptions = {
  groups: {
    id: string;
    name: string;
    admin: {id: string; full_name: string} | null;
    course_admin: {id: string; full_name: string} | null;
  }[];
};
