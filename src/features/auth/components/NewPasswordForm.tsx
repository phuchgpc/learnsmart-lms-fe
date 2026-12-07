import {Button} from '@astryxdesign/core/Button';
import {VStack} from '@astryxdesign/core/VStack';
import {zodResolver} from '@hookform/resolvers/zod';
import {useForm} from 'react-hook-form';
import {content} from '@/content/vi';
import {FormErrorBanner, FormPasswordField} from '@/shared/components/form';
import {useFormSubmit} from '@/shared/hooks/useFormSubmit';
import {PASSWORD_FIELD_MAP} from '../api/authApi';
import {
  NEW_PASSWORD_DEFAULTS,
  newPasswordSchema,
  type NewPasswordFormValues,
} from '../model/schemas';

const FIELDS = ['newPassword', 'confirmPassword'] as const;

export interface NewPasswordFormProps {
  submitLabel: string;
  onSubmit: (values: NewPasswordFormValues) => Promise<unknown>;
}

/** New password + confirmation. Used by the reset link and the first sign-in. */
export function NewPasswordForm({submitLabel, onSubmit}: NewPasswordFormProps) {
  const {fields} = content.auth;
  const form = useForm<NewPasswordFormValues>({
    resolver: zodResolver(newPasswordSchema),
    defaultValues: NEW_PASSWORD_DEFAULTS,
  });
  const {submit, formError, isSubmitting} = useFormSubmit(form, onSubmit, {
    fields: FIELDS,
    fieldMap: PASSWORD_FIELD_MAP,
  });

  return (
    <form noValidate onSubmit={submit}>
      <VStack gap={5}>
        <FormErrorBanner message={formError} />
        <FormPasswordField
          control={form.control}
          name="newPassword"
          label={fields.newPassword}
          description={fields.passwordHint}
          size="lg"
          isUnderlined
          autoComplete="new-password"
          hasAutoFocus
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
          label={submitLabel}
          isLoading={isSubmitting}
        />
      </VStack>
    </form>
  );
}
