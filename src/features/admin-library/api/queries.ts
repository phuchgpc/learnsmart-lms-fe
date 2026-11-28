import {keepPreviousData, useMutation, useQuery, useQueryClient} from '@tanstack/react-query';
import {openDownloadUrl} from '@/lib/browser/download';
import type {LibraryListParams} from '../model/types';
import {libraryApi} from './libraryApi';

export const libraryKeys = {
  all: ['library'] as const,
  group: (groupId: string) => [...libraryKeys.all, groupId] as const,
  list: (groupId: string, params: LibraryListParams) =>
    [...libraryKeys.group(groupId), params] as const,
};

export function useLibrary(groupId: string, params: LibraryListParams = {}) {
  return useQuery({
    queryKey: libraryKeys.list(groupId, params),
    queryFn: () => libraryApi.list(groupId, params),
    placeholderData: keepPreviousData,
  });
}

export function useUploadLibraryFile(groupId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      file,
      ...options
    }: {
      file: File;
      contentType?: string;
      onProgress?: (fraction: number) => void;
      signal?: AbortSignal;
    }) => libraryApi.upload(groupId, file, options),
    onSuccess: () => queryClient.invalidateQueries({queryKey: libraryKeys.group(groupId)}),
  });
}

/** Fetches a fresh 5-minute link and starts the download immediately. */
export function useDownloadLibraryFile(groupId: string) {
  return useMutation({
    mutationFn: ({fileId}: {fileId: string; filename: string}) =>
      libraryApi.getDownloadLink(groupId, fileId),
    onSuccess: ({url}, {filename}) => openDownloadUrl(url, filename),
  });
}

export function useDeleteLibraryFile(groupId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (fileId: string) => libraryApi.remove(groupId, fileId),
    onSuccess: () => queryClient.invalidateQueries({queryKey: libraryKeys.group(groupId)}),
  });
}
