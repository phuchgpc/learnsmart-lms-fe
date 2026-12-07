import {keepPreviousData, useMutation, useQuery, useQueryClient} from '@tanstack/react-query';
import {groupKeys} from '@/features/admin-groups';
import type {LearnerListParams, LearnerUpdate, NewLearner} from '../model/types';
import {learnersApi} from './learnersApi';

export const groupLearnerKeys = {
  all: ['learners'] as const,
  group: (groupId: string) => [...groupLearnerKeys.all, groupId] as const,
  list: (params: LearnerListParams) =>
    [...groupLearnerKeys.group(params.group), 'list', params] as const,
  detail: (groupId: string, userId: string) =>
    [...groupLearnerKeys.group(groupId), 'detail', userId] as const,
};

export function useLearners(params: LearnerListParams) {
  return useQuery({
    queryKey: groupLearnerKeys.list(params),
    queryFn: () => learnersApi.list(params),
    placeholderData: keepPreviousData,
  });
}

export function useLearner(groupId: string, userId: string) {
  return useQuery({
    queryKey: groupLearnerKeys.detail(groupId, userId),
    queryFn: () => learnersApi.get(groupId, userId),
  });
}

/** Learner changes also move the group's seat counters. */
function useInvalidateGroupLearners(groupId: string) {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({queryKey: groupLearnerKeys.group(groupId)}),
      queryClient.invalidateQueries({queryKey: groupKeys.all}),
    ]);
}

export function useAddLearner(groupId: string) {
  const invalidate = useInvalidateGroupLearners(groupId);
  return useMutation({
    mutationFn: (learner: Omit<NewLearner, 'group'>) =>
      learnersApi.add({...learner, group: groupId}),
    onSuccess: invalidate,
  });
}

export function useUpdateLearner(groupId: string) {
  const invalidate = useInvalidateGroupLearners(groupId);
  return useMutation({
    mutationFn: ({userId, changes}: {userId: string; changes: LearnerUpdate}) =>
      learnersApi.update(groupId, userId, changes),
    onSuccess: invalidate,
  });
}

export function useRemoveLearner(groupId: string) {
  const invalidate = useInvalidateGroupLearners(groupId);
  return useMutation({
    mutationFn: (userId: string) => learnersApi.remove(groupId, userId),
    onSuccess: invalidate,
  });
}

export function useBlockLearner(groupId: string) {
  const invalidate = useInvalidateGroupLearners(groupId);
  return useMutation({
    mutationFn: ({userId, isBlocked}: {userId: string; isBlocked: boolean}) =>
      isBlocked ? learnersApi.block(groupId, userId) : learnersApi.unblock(groupId, userId),
    onSuccess: invalidate,
  });
}

export function useSetLearnerStaff(groupId: string) {
  const invalidate = useInvalidateGroupLearners(groupId);
  return useMutation({
    mutationFn: ({userId, isStaff}: {userId: string; isStaff: boolean}) =>
      isStaff ? learnersApi.setStaff(groupId, userId) : learnersApi.unsetStaff(groupId, userId),
    onSuccess: invalidate,
  });
}

export function useResendInvitation(groupId: string) {
  return useMutation({
    mutationFn: (userId: string) => learnersApi.resendInvitation(groupId, userId),
  });
}

export function useImportLearners(groupId: string) {
  const invalidate = useInvalidateGroupLearners(groupId);
  return useMutation({
    mutationFn: (file: File) => learnersApi.import(groupId, file),
    onSuccess: invalidate,
  });
}
