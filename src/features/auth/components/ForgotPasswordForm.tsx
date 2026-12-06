import {Button} from '@astryxdesign/core/Button';
import {VStack} from '@astryxdesign/core/VStack';
import {zodResolver} from '@hookform/resolvers/zod';
import {useForm} from 'react-hook-form';
import {content} from '@/content/vi';
import {FormErrorBanner, FormTextField, UNDERLINE_FIELD} from '@/shared/components/form';
import {useFormSubmit} from '@/shared/hooks/useFormSubmit';
import {
  FORGOT_PASSWORD_DEFAULTS,
  forgotPasswordSchema,
  type ForgotPasswordFormValues,
} from '../model/schemas';

const FIELDS = ['email'] as const;

export interface ForgotPasswordFormProps {
  onSubmit: (values: ForgotPasswordFormValues) => Promise<unknown>;
}

export function ForgotPasswordForm({onSubmit}: ForgotPasswordFormProps) {
  const form = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: FORGOT_PASSWORD_DEFAULTS,
  });
  const {submit, formError, isSubmitting} = useFormSubmit(form, onSubmit, {fields: FIELDS});

  return (
    <form noValidate onSubmit={submit}>
      <VStack gap={5}>
        <FormErrorBanner message={formError} />
        <FormTextField
          control={form.control}
          name="email"
          type="email"
          label={content.auth.fields.email}
          size="lg"
          controlClassName={UNDERLINE_FIELD}
          autoComplete="email"
          inputMode="email"
          autoCapitalize="none"
          hasSpellCheck={false}
          hasAutoFocus
        />
        <Button
          type="submit"
          variant="primary"
          size="lg"
          width="100%"
          className="h-14 rounded-full font-bold"
          label={content.auth.forgotPassword.submit}
          isLoading={isSubmitting}
        />
      </VStack>
    </form>
  );
}
