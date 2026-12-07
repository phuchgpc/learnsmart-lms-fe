import {useEffect, useEffectEvent} from 'react';
import {zodResolver} from '@hookform/resolvers/zod';
import {Route} from 'lucide-react';
import {useForm} from 'react-hook-form';
import {content} from '@/content/vi';
import {FormDialog} from '@/shared/components/data';
import {FormErrorBanner, FormTextAreaField, FormTextField} from '@/shared/components/form';
import {useFormSubmit} from '@/shared/hooks/useFormSubmit';
import {useNotify} from '@/shared/hooks/useNotify';
import {
  useCreateLearningPath,
  useDeletePathCover,
  useUpdateLearningPath,
  useUploadPathCover,
} from '../api/queries';
import {useImageDraft} from '../hooks/useImageDraft';
import {learningPathInfoSchema, type LearningPathInfoValues} from '../model/schemas';
import type {CatalogLearningPath} from '../model/types';
import {ImageDraftField} from './ImageDraftField';

const FIELDS = ['title', 'description'] as const;
const copy = content.catalog.paths.info;

export interface LearningPathInfoDialogProps {
  /** The group the path belongs to. */
  groupId: string;
  /** The path to edit; omit to create one. */
  path?: CatalogLearningPath;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onCreated?: (path: CatalogLearningPath) => void;
}

/** New learning path, or the title, description and cover of one. */
export function LearningPathInfoDialog({
  groupId,
  path,
  isOpen,
  onOpenChange,
  onCreated,
}: LearningPathInfoDialogProps) {
  const notify = useNotify();
  const pathId = path?.id ?? '';
  const createPath = useCreateLearningPath(groupId);
  const updatePath = useUpdateLearningPath(groupId, pathId);
  const uploadCover = useUploadPathCover(groupId, pathId);
  const deleteCover = useDeletePathCover(groupId, pathId);
  const cover = useImageDraft(isOpen, path?.cover_url ?? null);

  const savedValues = (): LearningPathInfoValues => ({
    title: path?.title ?? '',
    description: path?.description ?? '',
  });
  const form = useForm<LearningPathInfoValues>({
    resolver: zodResolver(learningPathInfoSchema),
    defaultValues: savedValues(),
  });
  const resetToSaved = useEffectEvent(() => form.reset(savedValues()));
  useEffect(() => {
    if (isOpen) resetToSaved();
  }, [isOpen]);

  const {submit, formError, isSubmitting} = useFormSubmit(
    form,
    async values => {
      const input = {title: values.title.trim(), description: values.description.trim()};
      if (!path) {
        const created = await createPath.mutateAsync(input);
        notify.success(copy.created);
        onOpenChange(false);
        onCreated?.(created);
        return;
      }
      if (input.title !== path.title || input.description !== path.description) {
        await updatePath.mutateAsync(input);
      }
      if (cover.change === 'upload' && cover.file) await uploadCover.mutateAsync(cover.file);
      else if (cover.change === 'remove') await deleteCover.mutateAsync();
      notify.success(copy.saved);
      onOpenChange(false);
    },
    {fields: FIELDS},
  );

  return (
    <FormDialog
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      title={path ? copy.editTitle : copy.createTitle}
      submitLabel={path ? copy.save : copy.create}
      onSubmit={submit}
      isSubmitting={isSubmitting}
      width={560}
    >
      <FormErrorBanner message={formError} />
      <FormTextField control={form.control} name="title" label={copy.title} hasAutoFocus />
      <FormTextAreaField
        control={form.control}
        name="description"
        label={copy.description}
        rows={3}
      />
      {path && (
        <ImageDraftField
          draft={cover}
          label={copy.cover}
          hint={copy.coverHint}
          removeLabel={copy.removeCover}
          fallbackIcon={Route}
        />
      )}
    </FormDialog>
  );
}
