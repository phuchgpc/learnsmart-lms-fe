import {useMutation} from '@tanstack/react-query';
import {useAuth} from '@/features/auth';
import {authApi} from '@/features/auth/api/authApi';

/** Avatar changes go through /me/, then the signed-in user is read again (menu, profile). */
export function useUploadAvatar() {
  const {reloadUser} = useAuth();
  return useMutation({
    mutationFn: (image: Blob) => authApi.uploadAvatar(image),
    onSuccess: () => reloadUser(),
  });
}

export function useRemoveAvatar() {
  const {reloadUser} = useAuth();
  return useMutation({
    mutationFn: () => authApi.removeAvatar(),
    onSuccess: () => reloadUser(),
  });
}
