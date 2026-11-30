import {useEffect} from 'react';
import {zodResolver} from '@hookform/resolvers/zod';
import {useForm} from 'react-hook-form';
import {content} from '@/content/vi';
import {FormDialog} from '@/shared/components/data';
import {FormErrorBanner, FormTextField} from '@/shared/components/form';
import {useFormSubmit} from '@/shared/hooks/useFormSubmit';
import {useNotify} from '@/shared/hooks/useNotify';
import {useRenameStaff} from '../api/queries';
import {renameStaffSchema, type RenameStaffValues} from '../model/schemas';
import type {StaffMember} from '../model/types';

const FIELDS = ['fullName'] as const;
const FIELD_MAP = {fullName: 'full_name'} as const;

export interface RenameStaffDialogProps {
  /** The member to rename; null closes the dialog. */
  member: StaffMember | null;
  onClose: () => void;
}

export function RenameStaffDialog({member, onClose}: RenameStaffDialogProps) {
  const copy = content.staff.rename;
  const notify = useNotify();
  const rename = useRenameStaff();
  const form = useForm<RenameStaffValues>({
    resolver: zodResolver(renameStaffSchema),
    defaultValues: {fullName: ''},
  });

  const {reset} = form;
  useEffect(() => {
    if (member) reset({fullName: member.full_name});
  }, [member, reset]);

  const {submit, formError, isSubmitting} = useFormSubmit(
    form,
    async ({fullName}) => {
      if (!member) return;
      await rename.mutateAsync({userId: member.id, fullName: fullName.trim()});
      notify.success(copy.success);
      onClose();
    },
    {fields: FIELDS, fieldMap: FIELD_MAP},
  );

  return (
    <FormDialog
      isOpen={member !== null}
      onOpenChange={isOpen => !isOpen && onClose()}
      title={copy.title}
      subtitle={member?.email}
      submitLabel={copy.submit}
      onSubmit={submit}
      isSubmitting={isSubmitting}
    >
      <FormErrorBanner message={formError} />
      <FormTextField
        control={form.control}
        name="fullName"
        label={copy.fullName}
        autoComplete="off"
        hasAutoFocus
      />
    </FormDialog>
  );
}
