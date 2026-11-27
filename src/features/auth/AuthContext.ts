import {createContext} from 'react';
import type {Permission} from './model/permissions';
import type {AuthStatus, CurrentUser, LoginCredentials} from './model/types';

export interface AuthContextValue {
  status: AuthStatus;
  user: CurrentUser | null;
  permissions: ReadonlySet<Permission>;
  /** Signs in and resolves with the user (callers redirect by role). */
  login: (credentials: LoginCredentials) => Promise<CurrentUser>;
  logout: () => Promise<void>;
  /** Re-reads the signed-in user (e.g. after the first-sign-in password is set). */
  reloadUser: () => Promise<CurrentUser>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
