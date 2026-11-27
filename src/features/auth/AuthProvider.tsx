import {useCallback, useEffect, useMemo, useState, type ReactNode} from 'react';
import {useQueryClient} from '@tanstack/react-query';
import {tokenStore} from '@/lib/auth/tokenStore';
import {authApi} from './api/authApi';
import {AuthContext, type AuthContextValue} from './AuthContext';
import {getPermissions} from './model/permissions';
import type {AuthStatus, CurrentUser, LoginCredentials} from './model/types';

interface AuthState {
  status: AuthStatus;
  user: CurrentUser | null;
}

const ANONYMOUS: AuthState = {status: 'anonymous', user: null};

export function AuthProvider({children}: {children: ReactNode}) {
  const queryClient = useQueryClient();
  const [state, setState] = useState<AuthState>({status: 'loading', user: null});

  // Restore the session from the refresh cookie on start / reload.
  // The refresh is single-flight, so StrictMode's double effect sends one request.
  useEffect(() => {
    let isCancelled = false;
    (async () => {
      const hasSession = await authApi.restoreSession();
      if (!hasSession) {
        if (!isCancelled) setState(ANONYMOUS);
        return;
      }
      try {
        const user = await authApi.me();
        if (!isCancelled) setState({status: 'authenticated', user});
      } catch {
        if (!isCancelled) setState(ANONYMOUS);
      }
    })();
    return () => {
      isCancelled = true;
    };
  }, []);

  // A failed refresh mid-session clears the token: sign out locally.
  useEffect(
    () =>
      tokenStore.subscribe(token => {
        if (token !== null) return;
        setState(current => (current.status === 'authenticated' ? ANONYMOUS : current));
        queryClient.clear();
      }),
    [queryClient],
  );

  const login = useCallback(async (credentials: LoginCredentials) => {
    await authApi.login(credentials);
    const user = await authApi.me();
    setState({status: 'authenticated', user});
    return user;
  }, []);

  const reloadUser = useCallback(async () => {
    const user = await authApi.me();
    setState({status: 'authenticated', user});
    return user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      setState(ANONYMOUS);
      queryClient.clear();
    }
  }, [queryClient]);

  const value = useMemo<AuthContextValue>(
    () => ({
      status: state.status,
      user: state.user,
      permissions: getPermissions(state.user),
      login,
      logout,
      reloadUser,
    }),
    [state, login, logout, reloadUser],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}
