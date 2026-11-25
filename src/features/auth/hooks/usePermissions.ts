import {useCallback} from 'react';
import type {Permission} from '../model/permissions';
import {useAuth} from './useAuth';

export function usePermissions() {
  const {permissions} = useAuth();

  const can = useCallback(
    (permission: Permission | undefined) => permission === undefined || permissions.has(permission),
    [permissions],
  );

  const canAll = useCallback(
    (required: readonly Permission[]) => required.every(permission => permissions.has(permission)),
    [permissions],
  );

  return {permissions, can, canAll};
}
