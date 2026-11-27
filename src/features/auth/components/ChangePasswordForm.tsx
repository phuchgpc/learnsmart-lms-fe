import {Button} from '@astryxdesign/core/Button';
import {HStack} from '@astryxdesign/core/HStack';
import {VStack} from '@astryxdesign/core/VStack';
import {zodResolver} from '@hookform/resolvers/zod';
import {useForm} from 'react-hook-form';
import {content} from '@/content/vi';
import {FormErrorBanner, FormPasswordField} from '@/shared/components/form';
import {useFormSubmit} from '@/shared/hooks/useFormSubmit';
import {PASSWORD_CODE_FIELDS, PASSWORD_FIELD_MAP} from '../api/authApi';
import {
  CHANGE_PASSWORD_DEFAULTS,
  changePasswordSchema,
  type ChangePasswordFormValues,
} from '../model/schemas';

const FIELDS = ['currentPassword', 'newPassword', 'confirmPassword'] as const;

export interface ChangePasswordFormProps {
  onSubmit: (values: ChangePasswordFormValues) => Promise<unknown>;
}

/** Signed-in password change. Clears itself after a successful save. */
export function ChangePasswordForm({onSubmit}: ChangePasswordFormProps) {
  const {fields} = content.auth;
  const form = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: CHANGE_PASSWORD_DEFAULTS,
  });
  const {submit, formError, isSubmitting} = useFormSubmit(form, onSubmit, {
    fields: FIELDS,
    fieldMap: PASSWORD_FIELD_MAP,
    codeFields: PASSWORD_CODE_FIELDS,
    resetOnSuccess: true,
  });

  return (
    <form noValidate onSubmit={submit}>
      <VStack gap={5} maxWidth={400}>
        <FormErrorBanner message={formError} />
        <FormPasswordField
          control={form.control}
          name="currentPassword"
          label={fields.currentPassword}
          autoComplete="current-password"
        />
        <FormPasswordField
          control={form.control}
          name="newPassword"
          label={fields.newPassword}
          description={fields.passwordHint}
          autoComplete="new-password"
        />
        <FormPasswordField
          control={form.control}
          name="confirmPassword"
          label={fields.confirmPassword}
          autoComplete="new-password"
        />
        <HStack>
          <Button
            type="submit"
            variant="primary"
            label={content.auth.changePassword.submit}
            isLoading={isSubmitting}
          />
        </HStack>
      </VStack>
    </form>
  );
}
