import {keepPreviousData, useMutation, useQuery, useQueryClient} from '@tanstack/react-query';
import {openDownloadUrl} from '@/lib/browser/download';
import type {TemplateInput, TemplateListParams} from '../model/types';
import {certificateTemplatesApi} from './certificateTemplatesApi';

export const certificateKeys = {
  all: ['certificate-templates'] as const,
  list: (params: TemplateListParams) => [...certificateKeys.all, 'list', params] as const,
  template: (courseId: string) => [...certificateKeys.all, 'template', courseId] as const,
};

export function useCertificateTemplates(params: TemplateListParams) {
  return useQuery({
    queryKey: certificateKeys.list(params),
    queryFn: () => certificateTemplatesApi.list(params),
    placeholderData: keepPreviousData,
  });
}

export function useCertificateTemplate(courseId: string) {
  return useQuery({
    queryKey: certificateKeys.template(courseId),
    queryFn: () => certificateTemplatesApi.get(courseId),
  });
}

export function useSaveCertificateTemplate(courseId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: TemplateInput) => certificateTemplatesApi.save(courseId, input),
    onSuccess: template => {
      queryClient.setQueryData(certificateKeys.template(courseId), template);
      return queryClient.invalidateQueries({queryKey: certificateKeys.all});
    },
  });
}

export function useResetCertificateTemplate(courseId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => certificateTemplatesApi.reset(courseId),
    onSuccess: () => queryClient.invalidateQueries({queryKey: certificateKeys.all}),
  });
}

/** Fetches a fresh link to the sample PDF and starts the download. */
export function usePreviewCertificate(courseId: string) {
  return useMutation({
    mutationFn: (_: {filename: string}) => certificateTemplatesApi.preview(courseId),
    onSuccess: ({url}, {filename}) => openDownloadUrl(url, filename),
  });
}
