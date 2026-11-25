/**
 * Auth domain types (SAD 1.2, 5.7). TODO(schema): align field names with the OpenAPI schema.
 */
export type UserRole = 'learner' | 'staff' | 'master_admin';

/** Modules a staff account can be granted by the Master admin. */
export type AdminModule = 'users' | 'courses';

export interface CurrentUser {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  /** Granted admin modules; empty for learners. Master admin implicitly has all. */
  modules: AdminModule[];
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export type AuthStatus = 'loading' | 'authenticated' | 'anonymous';
