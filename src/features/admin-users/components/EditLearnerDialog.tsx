import {useEffect} from 'react';
import {zodResolver} from '@hookform/resolvers/zod';
import {useForm} from 'react-hook-form';
import {features} from '@/config/features';
import {content} from '@/content/vi';
import {FormDialog} from '@/shared/components/data';
import {FormErrorBanner, FormTextField} from '@/shared/components/form';
import {useFormSubmit} from '@/shared/hooks/useFormSubmit';
import {useNotify} from '@/shared/hooks/useNotify';
import {useUpdateLearner} from '../api/queries';
import {editLearnerSchema, toEmployeeCode, type EditLearnerValues} from '../model/schemas';
import type {GroupLearner, LearnerUpdate} from '../model/types';

const FIELDS = ['fullName', 'employeeCode'] as const;
const FIELD_MAP = {fullName: 'full_name', employeeCode: 'employee_code'} as const;
const CODE_FIELDS = {employee_code_taken: 'employeeCode'} as const;

export interface EditLearnerDialogProps {
  groupId: string;
  /** The learner to edit; null closes the dialog. */
  learner: GroupLearner | null;
  onClose: () => void;
}

/**
 * The learner's account details the group admin keeps: name, and the employee code where the
 * backend has it (without it this is the old "Đổi tên").
 */
export function EditLearnerDialog({groupId, learner, onClose}: EditLearnerDialogProps) {
  const copy = content.admin.learners;
  const dialog = features.employeeCode ? copy.edit : copy.rename;
  const notify = useNotify();
  const update = useUpdateLearner(groupId);
  const form = useForm<EditLearnerValues>({
    resolver: zodResolver(editLearnerSchema),
    defaultValues: {fullName: '', employeeCode: ''},
  });

  const {reset} = form;
  useEffect(() => {
    if (learner) reset({fullName: learner.full_name, employeeCode: learner.employee_code ?? ''});
  }, [learner, reset]);

  const {submit, formError, isSubmitting} = useFormSubmit(
    form,
    async ({fullName, employeeCode}) => {
      if (!learner) return;
      const changes: LearnerUpdate = {full_name: fullName.trim()};
      if (features.employeeCode) changes.employee_code = toEmployeeCode(employeeCode);
      await update.mutateAsync({userId: learner.id, changes});
      notify.success(dialog.success);
      onClose();
    },
    {fields: FIELDS, fieldMap: FIELD_MAP, codeFields: CODE_FIELDS},
  );

  return (
    <FormDialog
      isOpen={learner !== null}
      onOpenChange={isOpen => !isOpen && onClose()}
      title={dialog.title}
      subtitle={learner?.email}
      submitLabel={dialog.submit}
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
      {features.employeeCode && (
        <FormTextField
          control={form.control}
          name="employeeCode"
          label={copy.add.employeeCode}
          description={copy.edit.employeeCodeHint}
          autoComplete="off"
          autoCapitalize="characters"
          hasSpellCheck={false}
        />
      )}
    </FormDialog>
  );
}
