/**
 * Auth domain (integration doc §6).
 * Roles: `learner`, and `group_admin` ("giáo viên chủ nhiệm", usually also a learner).
 * Proposed (docs/staff-api-de-xuat.md): `course_admin` ("giáo viên bộ môn") and
 * `master_admin` (manages staff). Super admins (`is_staff`) work in Django Admin, not here.
 */
export type UserRole = 'learner' | 'group_admin' | 'course_admin' | 'master_admin';

export interface GroupRef {
  id: string;
  name: string;
}

/** GET /me/ as returned by the API. */
export interface MeDto {
  id: string;
  email: string;
  full_name: string;
  avatar_url: string | null;
  roles: UserRole[];
  admin_groups: GroupRef[];
  /** Groups where the user is course staff (settings and reports only). */
  staff_groups?: GroupRef[];
  is_staff: boolean;
  created_at: string;
}

/** The signed-in user, as the app uses it. */
export interface CurrentUser {
  id: string;
  email: string;
  fullName: string;
  /** Signed, short-lived URL: re-read from /me/, never store. */
  avatarUrl: string | null;
  roles: UserRole[];
  /** Groups this user administers. */
  adminGroups: GroupRef[];
  /** Groups where the user is course staff. */
  staffGroups: GroupRef[];
  isStaff: boolean;
  createdAt: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
  /** Cloudflare Turnstile token, when Turnstile is enabled. */
  turnstileToken?: string;
}

/** uid + token from an emailed link (reset password, invitation). Opaque: send as-is. */
export interface EmailLink {
  uid: string;
  token: string;
}

export type AuthStatus = 'loading' | 'authenticated' | 'anonymous';
