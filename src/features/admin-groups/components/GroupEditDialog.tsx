import {useEffect, useMemo, useState} from 'react';
import {useToast} from '@astryxdesign/core/Toast';
import {zodResolver} from '@hookform/resolvers/zod';
import {Controller, useForm} from 'react-hook-form';
import {features} from '@/config/features';
import {content} from '@/content/vi';
import {accentToStore} from '@/lib/color/accent';
import {presetOfCover} from '@/shared/config/groupCovers';
import {FormDialog} from '@/shared/components/data';
import {FormErrorBanner, FormTextAreaField, FormTextField} from '@/shared/components/form';
import {useFormSubmit} from '@/shared/hooks/useFormSubmit';
import {useResetOnOpen} from '@/shared/hooks/useResetOnOpen';
import {useDeleteGroupCover, useUpdateGroup, useUploadGroupCover} from '../api/queries';
import {
  coverPreviewUrl,
  endsWithDefaultCover,
  pickedPreset,
  presetCoverFile,
  type CoverChoice,
  type CoverSource,
} from '../model/cover';
import {groupEditSchema, type GroupEditValues} from '../model/schemas';
import type {Group} from '../model/types';
import {GroupAccentField} from './GroupAccentField';
import {GroupCoverField} from './GroupCoverField';

const FIELDS = ['name', 'description', 'accentColor'] as const;
const FIELD_MAP = {accentColor: 'accent_color'} as const;
const CODE_FIELDS = {group_name_taken: 'name'} as const;

export interface GroupEditDialogProps {
  group: Group;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

/**
 * Edit name, description, accent color and cover — a preset or an upload (integration doc §8.1;
 * `accent_color` is a proposed field the mock backend already serves).
 */
export function GroupEditDialog({group, isOpen, onOpenChange}: GroupEditDialogProps) {
  const copy = content.admin.group.edit;
  const showToast = useToast();
  const updateGroup = useUpdateGroup(group.id);
  const uploadCover = useUploadGroupCover(group.id);
  const deleteCover = useDeleteGroupCover(group.id);

  const form = useForm<GroupEditValues>({
    resolver: zodResolver(groupEditSchema),
    defaultValues: {
      name: group.name,
      description: group.description,
      accentColor: group.accent_color ?? '',
    },
  });
  const [cover, setCover] = useState<CoverChoice>({kind: 'keep'});
  const [coverSource, setCoverSource] = useState<CoverSource>('preset');

  // Start from the saved values each time the dialog opens.
  useResetOnOpen(isOpen, () => {
    setCover({kind: 'keep'});
    setCoverSource(group.cover_url && !presetOfCover(group.cover_url) ? 'upload' : 'preset');
  });
  const {reset} = form;
  useEffect(() => {
    if (isOpen) {
      reset({
        name: group.name,
        description: group.description,
        accentColor: group.accent_color ?? '',
      });
    }
  }, [isOpen, group.name, group.description, group.accent_color, reset]);

  const coverFile = cover.kind === 'file' ? cover.file : null;
  const fileUrl = useMemo(() => (coverFile ? URL.createObjectURL(coverFile) : null), [coverFile]);
  useEffect(
    () => () => {
      if (fileUrl) URL.revokeObjectURL(fileUrl);
    },
    [fileUrl],
  );

  const {submit, formError, isSubmitting} = useFormSubmit(
    form,
    async values => {
      const name = values.name.trim();
      // The API stores "" for the default color (null is refused) and upper-cases the value.
      const accentColor = accentToStore(values.accentColor);
      const accent = features.groupAccent ? {accent_color: accentColor ?? ''} : {};
      if (
        name !== group.name ||
        values.description !== group.description ||
        (features.groupAccent &&
          (accentColor?.toLowerCase() ?? '') !== (group.accent_color?.toLowerCase() ?? ''))
      ) {
        await updateGroup.mutateAsync({name, description: values.description, ...accent});
      }
      if (cover.kind === 'file') await uploadCover.mutateAsync(cover.file);
      else if (cover.kind === 'preset' && cover.preset !== presetOfCover(group.cover_url)) {
        await uploadCover.mutateAsync(await presetCoverFile(cover.preset));
      } else if (cover.kind === 'default' && group.cover_url) await deleteCover.mutateAsync();
      showToast({body: copy.success, uniqueID: `group-saved-${group.id}`});
      onOpenChange(false);
    },
    {fields: FIELDS, fieldMap: FIELD_MAP, codeFields: CODE_FIELDS},
  );

  return (
    <FormDialog
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      title={copy.title}
      submitLabel={copy.submit}
      onSubmit={submit}
      isSubmitting={isSubmitting}
      width={520}
    >
      <FormErrorBanner message={formError} />
      <FormTextField control={form.control} name="name" label={copy.name} />
      <FormTextAreaField
        control={form.control}
        name="description"
        label={copy.description}
        rows={3}
      />
      {features.groupAccent && (
        <Controller
          control={form.control}
          name="accentColor"
          render={({field, fieldState}) => (
            <GroupAccentField
              value={field.value}
              onChange={field.onChange}
              error={fieldState.error?.message}
              isDisabled={isSubmitting}
            />
          )}
        />
      )}
      <GroupCoverField
        previewUrl={coverPreviewUrl(cover, group.cover_url, fileUrl)}
        isDefault={endsWithDefaultCover(cover, group.cover_url)}
        source={coverSource}
        onSourceChange={setCoverSource}
        pickedPreset={pickedPreset(cover, group.cover_url)}
        file={coverFile}
        onChange={setCover}
        isDisabled={isSubmitting}
      />
    </FormDialog>
  );
}
