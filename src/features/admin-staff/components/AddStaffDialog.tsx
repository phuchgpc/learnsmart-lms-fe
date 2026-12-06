import {useEffect} from 'react';
import {zodResolver} from '@hookform/resolvers/zod';
import {useForm} from 'react-hook-form';
import {content} from '@/content/vi';
import {FormDialog} from '@/shared/components/data';
import {FormErrorBanner, FormTextField} from '@/shared/components/form';
import {useFormSubmit} from '@/shared/hooks/useFormSubmit';
import {useNotify} from '@/shared/hooks/useNotify';
import {useAddStaff, useStaffScopeOptions} from '../api/queries';
import {
  addStaffSchema,
  EMPTY_PERMISSIONS,
  toStaffPermissions,
  type AddStaffValues,
} from '../model/schemas';
import {StaffPermissionFields} from './StaffPermissionFields';

const FIELDS = ['email', 'fullName', 'modules', 'groupIds', 'courseGroupId'] as const;
const FIELD_MAP = {
  fullName: 'full_name',
  modules: 'permissions',
  groupIds: 'group_ids',
  courseGroupId: 'course_group_id',
} as const;
const CODE_FIELDS = {already_staff: 'email'} as const;
const DEFAULTS: AddStaffValues = {email: '', fullName: '', ...EMPTY_PERMISSIONS};

export interface AddStaffDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

/** New staff member with their module rights. New emails get an invitation to set a password. */
export function AddStaffDialog({isOpen, onOpenChange}: AddStaffDialogProps) {
  const copy = content.staff;
  const notify = useNotify();
  const addStaff = useAddStaff();
  const options = useStaffScopeOptions({isEnabled: isOpen});
  const form = useForm<AddStaffValues>({
    resolver: zodResolver(addStaffSchema),
    defaultValues: DEFAULTS,
  });

  const {reset} = form;
  useEffect(() => {
    if (isOpen) reset(DEFAULTS);
  }, [isOpen, reset]);

  const {submit, formError, isSubmitting} = useFormSubmit(
    form,
    async values => {
      const member = await addStaff.mutateAsync({
        email: values.email.trim(),
        full_name: values.fullName.trim(),
        ...toStaffPermissions(values),
      });
      notify.success(
        member.status === 'pending'
          ? copy.add.invited(member.email)
          : copy.add.granted(member.full_name),
      );
      onOpenChange(false);
    },
    {fields: FIELDS, fieldMap: FIELD_MAP, codeFields: CODE_FIELDS},
  );

  return (
    <FormDialog
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      title={copy.add.title}
      subtitle={copy.add.subtitle}
      submitLabel={copy.add.submit}
      onSubmit={submit}
      isSubmitting={isSubmitting}
      width={560}
    >
      <FormErrorBanner message={formError ?? (options.error ? copy.optionsError : null)} />
      <FormTextField
        control={form.control}
        name="email"
        type="email"
        label={copy.add.email}
        autoComplete="off"
        inputMode="email"
        autoCapitalize="none"
        hasSpellCheck={false}
        hasAutoFocus
      />
      <FormTextField
        control={form.control}
        name="fullName"
        label={copy.add.fullName}
        description={copy.add.fullNameHint}
        autoComplete="off"
        autoCapitalize="words"
      />
      <StaffPermissionFields
        control={form.control}
        options={options.data}
        isLoading={options.isPending}
      />
    </FormDialog>
  );
}
