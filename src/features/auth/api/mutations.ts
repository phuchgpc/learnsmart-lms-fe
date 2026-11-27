import {useMutation} from '@tanstack/react-query';
import type {EmailLink} from '../model/types';
import {authApi, type PasswordChange} from './authApi';

export function useRequestPasswordReset() {
  return useMutation({mutationFn: (email: string) => authApi.requestPasswordReset(email)});
}

export function useChangePassword() {
  return useMutation({mutationFn: (change: PasswordChange) => authApi.changePassword(change)});
}

interface LinkPassword {
  link: EmailLink;
  newPassword: string;
}

export function useConfirmPasswordReset() {
  return useMutation({
    mutationFn: ({link, newPassword}: LinkPassword) =>
      authApi.confirmPasswordReset(link, newPassword),
  });
}

export function useAcceptInvitation() {
  return useMutation({
    mutationFn: ({link, newPassword}: LinkPassword) => authApi.acceptInvitation(link, newPassword),
  });
}
