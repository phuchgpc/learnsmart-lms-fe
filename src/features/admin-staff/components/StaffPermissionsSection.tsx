import {useEffect, useId} from 'react';
import {Button} from '@astryxdesign/core/Button';
import {HStack} from '@astryxdesign/core/HStack';
import {VStack} from '@astryxdesign/core/VStack';
import {zodResolver} from '@hookform/resolvers/zod';
import {useForm} from 'react-hook-form';
import {content} from '@/content/vi';
import {SectionHeader} from '@/shared/components';
import {FormErrorBanner} from '@/shared/components/form';
import {useFormSubmit} from '@/shared/hooks/useFormSubmit';
import {useNotify} from '@/shared/hooks/useNotify';
import {useSetStaffPermissions} from '../api/queries';
import {
  staffPermissionsSchema,
  toPermissionValues,
  toStaffPermissions,
  type StaffPermissionsValues,
} from '../model/schemas';
import type {StaffMember, StaffScopeOptions} from '../model/types';
import {StaffPermissionFields} from './StaffPermissionFields';

const FIELDS = ['modules', 'groupIds', 'courseGroupId'] as const;
const FIELD_MAP = {
  modules: 'permissions',
  groupIds: 'group_ids',
  courseGroupId: 'course_group_id',
} as const;

export interface StaffPermissionsSectionProps {
  member: StaffMember;
  options: StaffScopeOptions | undefined;
  isOptionsLoading: boolean;
  hasOptionsError: boolean;
}

/** A member's module rights as a form: tick modules, pick their scope, save. */
export function StaffPermissionsSection({
  member,
  options,
  isOptionsLoading,
  hasOptionsError,
}: StaffPermissionsSectionProps) {
  const copy = content.staff;
  const headingId = useId();
  const notify = useNotify();
  const save = useSetStaffPermissions(member.id);
  const form = useForm<StaffPermissionsValues>({
    resolver: zodResolver(staffPermissionsSchema),
    defaultValues: toPermissionValues(member),
  });

  // New data (saved here, or changed elsewhere) becomes the clean state.
  const {reset} = form;
  useEffect(() => {
    reset(toPermissionValues(member));
  }, [member, reset]);

  const {submit, formError, isSubmitting} = useFormSubmit(
    form,
    async values => {
      const saved = await save.mutateAsync(toStaffPermissions(values));
      reset(toPermissionValues(saved));
      notify.success(copy.detail.saved);
    },
    {fields: FIELDS, fieldMap: FIELD_MAP},
  );

  const {isDirty} = form.formState;

  return (
    <VStack as="section" gap={4} aria-labelledby={headingId}>
      <SectionHeader
        id={headingId}
        title={copy.detail.permissionsTitle}
        description={copy.detail.permissionsDescription}
      />
      <form noValidate onSubmit={submit}>
        <VStack gap={5}>
          <FormErrorBanner message={formError ?? (hasOptionsError ? copy.optionsError : null)} />
          <StaffPermissionFields
            control={form.control}
            options={options}
            isLoading={isOptionsLoading}
            member={member}
          />
          <HStack gap={2} wrap="wrap">
            <Button
              type="submit"
              variant="primary"
              label={copy.detail.save}
              isLoading={isSubmitting}
              isDisabled={!isDirty}
            />
            {isDirty && (
              <Button variant="ghost" label={copy.detail.discard} onClick={() => reset()} />
            )}
          </HStack>
        </VStack>
      </form>
    </VStack>
  );
}
