import {useEffect} from 'react';
import {zodResolver} from '@hookform/resolvers/zod';
import {useForm} from 'react-hook-form';
import {features} from '@/config/features';
import {content} from '@/content/vi';
import {FormDialog} from '@/shared/components/data';
import {FormErrorBanner, FormTextField} from '@/shared/components/form';
import {useFormSubmit} from '@/shared/hooks/useFormSubmit';
import {useNotify} from '@/shared/hooks/useNotify';
import {useAddLearner} from '../api/queries';
import {addLearnerSchema, toEmployeeCode, type AddLearnerValues} from '../model/schemas';

const FIELDS = ['email', 'fullName', 'employeeCode'] as const;
const FIELD_MAP = {fullName: 'full_name', employeeCode: 'employee_code'} as const;
const CODE_FIELDS = {already_member: 'email', employee_code_taken: 'employeeCode'} as const;
const DEFAULTS: AddLearnerValues = {email: '', fullName: '', employeeCode: ''};

export interface AddLearnerDialogProps {
  groupId: string;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

/** Adds one learner; the backend creates the account and emails the invitation. */
export function AddLearnerDialog({groupId, isOpen, onOpenChange}: AddLearnerDialogProps) {
  const copy = content.admin.learners.add;
  const notify = useNotify();
  const addLearner = useAddLearner(groupId);
  const form = useForm<AddLearnerValues>({
    resolver: zodResolver(addLearnerSchema),
    defaultValues: DEFAULTS,
  });

  const {reset} = form;
  useEffect(() => {
    if (isOpen) reset(DEFAULTS);
  }, [isOpen, reset]);

  const {submit, formError, isSubmitting} = useFormSubmit(
    form,
    async ({email, fullName, employeeCode}) => {
      const learner = await addLearner.mutateAsync({
        email: email.trim(),
        full_name: fullName.trim(),
        ...(features.employeeCode ? {employee_code: toEmployeeCode(employeeCode)} : {}),
      });
      notify.success(copy.success(learner.email));
      onOpenChange(false);
    },
    {fields: FIELDS, fieldMap: FIELD_MAP, codeFields: CODE_FIELDS},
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
    >
      <FormErrorBanner message={formError} />
      <FormTextField
        control={form.control}
        name="email"
        type="email"
        label={copy.email}
        autoComplete="off"
        inputMode="email"
        autoCapitalize="none"
        hasSpellCheck={false}
        hasAutoFocus
      />
      <FormTextField
        control={form.control}
        name="fullName"
        label={copy.fullName}
        description={copy.fullNameHint}
        autoComplete="off"
        autoCapitalize="words"
      />
      {features.employeeCode && (
        <FormTextField
          control={form.control}
          name="employeeCode"
          label={copy.employeeCode}
          description={copy.employeeCodeHint}
          autoComplete="off"
          autoCapitalize="characters"
          hasSpellCheck={false}
        />
      )}
    </FormDialog>
  );
}
