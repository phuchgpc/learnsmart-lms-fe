import {useEffect, useEffectEvent} from 'react';
import {zodResolver} from '@hookform/resolvers/zod';
import {useForm, useWatch} from 'react-hook-form';
import {content} from '@/content/vi';
import {AppIcon} from '@/shared/components';
import {FormDialog} from '@/shared/components/data';
import {FormErrorBanner, FormRadioListField} from '@/shared/components/form';
import {useFormSubmit} from '@/shared/hooks/useFormSubmit';
import {useNotify} from '@/shared/hooks/useNotify';
import {RESOURCE_KIND_STYLES} from '../config/resources';
import {useContentUpload} from '../hooks/useContentUpload';
import {resourceUploadSchema, type ResourceUploadValues} from '../model/schemas';
import {UPLOAD_KINDS} from '../model/types';
import {ContentFileField} from './ContentFileField';

const FIELDS = ['kind'] as const;
const copy = content.catalog.resources.uploadDialog;
const lessonCopy = content.catalog.lesson;

const KIND_OPTIONS = UPLOAD_KINDS.map(kind => ({
  value: kind,
  label: RESOURCE_KIND_STYLES[kind].label,
  description: lessonCopy.kinds[kind].description,
  startContent: <AppIcon icon={RESOURCE_KIND_STYLES[kind].icon} />,
}));

export interface ResourceUploadDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

/** Upload a video or SCORM package to the library, to attach to lessons later. */
export function ResourceUploadDialog({isOpen, onOpenChange}: ResourceUploadDialogProps) {
  const notify = useNotify();
  const form = useForm<ResourceUploadValues>({
    resolver: zodResolver(resourceUploadSchema),
    defaultValues: {kind: 'video'},
  });
  const kind = useWatch({control: form.control, name: 'kind'});
  const upload = useContentUpload(kind, isOpen);

  const resetForm = useEffectEvent(() => form.reset({kind: 'video'}));
  useEffect(() => {
    if (isOpen) resetForm();
  }, [isOpen]);

  const {submit, formError, isSubmitting} = useFormSubmit(
    form,
    async values => {
      if (!upload.file) {
        upload.setError(lessonCopy.validation.fileRequired[values.kind]);
        return;
      }
      if (upload.error) return;
      const uploadedId = await upload.upload();
      if (!uploadedId) return;
      notify.success(copy.done[values.kind]);
      onOpenChange(false);
    },
    {fields: FIELDS},
  );

  return (
    <FormDialog
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      title={copy.title}
      subtitle={copy.subtitle}
      submitLabel={copy.submit}
      onSubmit={submit}
      isSubmitting={isSubmitting}
      width={560}
    >
      <FormErrorBanner message={formError} />
      <FormRadioListField
        control={form.control}
        name="kind"
        label={copy.kindLabel}
        options={KIND_OPTIONS}
      />
      <ContentFileField
        kind={kind}
        upload={upload}
        label={lessonCopy.file[kind]}
        description={lessonCopy.kinds[kind].description}
        isDisabled={isSubmitting}
      />
    </FormDialog>
  );
}
