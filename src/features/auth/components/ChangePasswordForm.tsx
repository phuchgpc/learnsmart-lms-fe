import {Button} from '@astryxdesign/core/Button';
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

/**
 * Signed-in password change, centred, with the sign-in form's look (underlined fields, full-width
 * round button). Clears itself after a successful save.
 */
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
      <VStack gap={5} width="100%" maxWidth={400} className="mx-auto">
        <FormErrorBanner message={formError} />
        <FormPasswordField
          control={form.control}
          name="currentPassword"
          label={fields.currentPassword}
          size="lg"
          isUnderlined
          autoComplete="current-password"
        />
        <FormPasswordField
          control={form.control}
          name="newPassword"
          label={fields.newPassword}
          description={fields.passwordHint}
          size="lg"
          isUnderlined
          autoComplete="new-password"
        />
        <FormPasswordField
          control={form.control}
          name="confirmPassword"
          label={fields.confirmPassword}
          size="lg"
          isUnderlined
          autoComplete="new-password"
        />
        <Button
          type="submit"
          variant="primary"
          size="lg"
          width="100%"
          className="h-14 rounded-full font-bold"
          label={content.auth.changePassword.submit}
          isLoading={isSubmitting}
        />
      </VStack>
    </form>
  );
}
