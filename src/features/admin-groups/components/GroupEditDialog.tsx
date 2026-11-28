import {useEffect, useMemo, useState} from 'react';
import {Button} from '@astryxdesign/core/Button';
import {FileInput} from '@astryxdesign/core/FileInput';
import {Text} from '@astryxdesign/core/Text';
import {useToast} from '@astryxdesign/core/Toast';
import {VStack} from '@astryxdesign/core/VStack';
import {zodResolver} from '@hookform/resolvers/zod';
import {Trash2, UsersRound} from 'lucide-react';
import {useForm} from 'react-hook-form';
import {content} from '@/content/vi';
import {AppIcon, CoverImage} from '@/shared/components';
import {FormDialog} from '@/shared/components/data';
import {FormErrorBanner, FormTextAreaField, FormTextField} from '@/shared/components/form';
import {useFormSubmit} from '@/shared/hooks/useFormSubmit';
import {useResetOnOpen} from '@/shared/hooks/useResetOnOpen';
import {useDeleteGroupCover, useUpdateGroup, useUploadGroupCover} from '../api/queries';
import {groupEditSchema, type GroupEditValues} from '../model/schemas';
import {GROUP_COVER_RULES, type Group} from '../model/types';

const FIELDS = ['name', 'description'] as const;
const CODE_FIELDS = {group_name_taken: 'name'} as const;

export interface GroupEditDialogProps {
  group: Group;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

/** Edit name, description and cover (integration doc §8.1). */
export function GroupEditDialog({group, isOpen, onOpenChange}: GroupEditDialogProps) {
  const copy = content.admin.group.edit;
  const showToast = useToast();
  const updateGroup = useUpdateGroup(group.id);
  const uploadCover = useUploadGroupCover(group.id);
  const deleteCover = useDeleteGroupCover(group.id);

  const form = useForm<GroupEditValues>({
    resolver: zodResolver(groupEditSchema),
    defaultValues: {name: group.name, description: group.description},
  });
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [isCoverRemoved, setIsCoverRemoved] = useState(false);

  // Start from the saved values each time the dialog opens.
  useResetOnOpen(isOpen, () => {
    setCoverFile(null);
    setIsCoverRemoved(false);
  });
  const {reset} = form;
  useEffect(() => {
    if (isOpen) reset({name: group.name, description: group.description});
  }, [isOpen, group.name, group.description, reset]);

  const previewUrl = useMemo(
    () => (coverFile ? URL.createObjectURL(coverFile) : null),
    [coverFile],
  );
  useEffect(
    () => () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    },
    [previewUrl],
  );
  const shownCover = previewUrl ?? (isCoverRemoved ? null : group.cover_url);

  const {submit, formError, isSubmitting} = useFormSubmit(
    form,
    async values => {
      const name = values.name.trim();
      if (name !== group.name || values.description !== group.description) {
        await updateGroup.mutateAsync({name, description: values.description});
      }
      if (coverFile) await uploadCover.mutateAsync(coverFile);
      else if (isCoverRemoved && group.cover_url) await deleteCover.mutateAsync();
      showToast({body: copy.success, uniqueID: `group-saved-${group.id}`});
      onOpenChange(false);
    },
    {fields: FIELDS, codeFields: CODE_FIELDS},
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
      <FormTextField
        control={form.control}
        name="name"
        label={copy.name}
        description={copy.nameHint}
      />
      <FormTextAreaField
        control={form.control}
        name="description"
        label={copy.description}
        rows={3}
      />
      <VStack gap={2}>
        <Text type="label">{copy.cover}</Text>
        <CoverImage src={shownCover} fallbackIcon={UsersRound} />
        <FileInput
          label={copy.cover}
          isLabelHidden
          description={copy.coverHint}
          accept={GROUP_COVER_RULES.accept.join(',')}
          maxSize={GROUP_COVER_RULES.maxBytes}
          value={coverFile}
          onChange={files => {
            setCoverFile(Array.isArray(files) ? (files[0] ?? null) : files);
            setIsCoverRemoved(false);
          }}
        />
        {shownCover && !coverFile && (
          <Button
            variant="ghost"
            label={copy.removeCover}
            icon={<AppIcon icon={Trash2} />}
            onClick={() => setIsCoverRemoved(true)}
            className="self-start"
          />
        )}
      </VStack>
    </FormDialog>
  );
}
