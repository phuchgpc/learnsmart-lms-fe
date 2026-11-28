import {useEffect} from 'react';
import {zodResolver} from '@hookform/resolvers/zod';
import {useForm} from 'react-hook-form';
import {content} from '@/content/vi';
import {FormDialog} from '@/shared/components/data';
import {FormErrorBanner, FormTextField} from '@/shared/components/form';
import {useFormSubmit} from '@/shared/hooks/useFormSubmit';
import {useNotify} from '@/shared/hooks/useNotify';
import {useRenameLearner} from '../api/queries';
import {renameLearnerSchema, type RenameLearnerValues} from '../model/schemas';
import type {GroupLearner} from '../model/types';

const FIELDS = ['fullName'] as const;
const FIELD_MAP = {fullName: 'full_name'} as const;

export interface RenameLearnerDialogProps {
  groupId: string;
  /** The learner to rename; null closes the dialog. */
  learner: GroupLearner | null;
  onClose: () => void;
}

export function RenameLearnerDialog({groupId, learner, onClose}: RenameLearnerDialogProps) {
  const copy = content.admin.learners;
  const notify = useNotify();
  const rename = useRenameLearner(groupId);
  const form = useForm<RenameLearnerValues>({
    resolver: zodResolver(renameLearnerSchema),
    defaultValues: {fullName: ''},
  });

  const {reset} = form;
  useEffect(() => {
    if (learner) reset({fullName: learner.full_name});
  }, [learner, reset]);

  const {submit, formError, isSubmitting} = useFormSubmit(
    form,
    async ({fullName}) => {
      if (!learner) return;
      await rename.mutateAsync({userId: learner.id, fullName: fullName.trim()});
      notify.success(copy.rename.success);
      onClose();
    },
    {fields: FIELDS, fieldMap: FIELD_MAP},
  );

  return (
    <FormDialog
      isOpen={learner !== null}
      onOpenChange={isOpen => !isOpen && onClose()}
      title={copy.rename.title}
      subtitle={learner?.email}
      submitLabel={copy.rename.submit}
      onSubmit={submit}
      isSubmitting={isSubmitting}
    >
      <FormErrorBanner message={formError} />
      <FormTextField
        control={form.control}
        name="fullName"
        label={copy.add.fullName}
        description={copy.add.fullNameHint}
        autoComplete="off"
        hasAutoFocus
      />
    </FormDialog>
  );
}
