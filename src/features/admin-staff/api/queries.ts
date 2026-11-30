import {keepPreviousData, useMutation, useQuery, useQueryClient} from '@tanstack/react-query';
import type {NewStaffMember, StaffListParams, StaffPermissions} from '../model/types';
import {staffApi} from './staffApi';

export const staffKeys = {
  all: ['staff'] as const,
  list: (params: StaffListParams) => [...staffKeys.all, 'list', params] as const,
  detail: (userId: string) => [...staffKeys.all, 'detail', userId] as const,
  scopeOptions: () => [...staffKeys.all, 'scope-options'] as const,
};

export function useStaffList(params: StaffListParams) {
  return useQuery({
    queryKey: staffKeys.list(params),
    queryFn: () => staffApi.list(params),
    placeholderData: keepPreviousData,
  });
}

export function useStaffMember(userId: string) {
  return useQuery({queryKey: staffKeys.detail(userId), queryFn: () => staffApi.get(userId)});
}

export function useStaffScopeOptions({isEnabled = true}: {isEnabled?: boolean} = {}) {
  return useQuery({
    queryKey: staffKeys.scopeOptions(),
    queryFn: () => staffApi.scopeOptions(),
    enabled: isEnabled,
  });
}

/** Any change can move a group between staff members: refresh every staff query. */
function useInvalidateStaff() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({queryKey: staffKeys.all});
}

export function useAddStaff() {
  const invalidate = useInvalidateStaff();
  return useMutation({
    mutationFn: (member: NewStaffMember) => staffApi.add(member),
    onSuccess: invalidate,
  });
}

export function useRenameStaff() {
  const invalidate = useInvalidateStaff();
  return useMutation({
    mutationFn: ({userId, fullName}: {userId: string; fullName: string}) =>
      staffApi.rename(userId, fullName),
    onSuccess: invalidate,
  });
}

export function useSetStaffPermissions(userId: string) {
  const invalidate = useInvalidateStaff();
  return useMutation({
    mutationFn: (permissions: StaffPermissions) => staffApi.setPermissions(userId, permissions),
    onSuccess: invalidate,
  });
}

export function useRemoveStaff() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) => staffApi.remove(userId),
    // The member's own page would 404 on refetch: drop it, refresh the rest.
    onSuccess: (_, userId) => {
      queryClient.removeQueries({queryKey: staffKeys.detail(userId)});
      return queryClient.invalidateQueries({queryKey: staffKeys.all});
    },
  });
}

export function useLockStaff() {
  const invalidate = useInvalidateStaff();
  return useMutation({
    mutationFn: ({userId, isLocked}: {userId: string; isLocked: boolean}) =>
      isLocked ? staffApi.lock(userId) : staffApi.unlock(userId),
    onSuccess: invalidate,
  });
}

export function useResendStaffInvitation() {
  return useMutation({mutationFn: (userId: string) => staffApi.resendInvitation(userId)});
}
