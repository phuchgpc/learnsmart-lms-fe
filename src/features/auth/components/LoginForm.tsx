import {Button} from '@astryxdesign/core/Button';
import {HStack} from '@astryxdesign/core/HStack';
import {Link} from '@astryxdesign/core/Link';
import {VStack} from '@astryxdesign/core/VStack';
import {zodResolver} from '@hookform/resolvers/zod';
import {useForm} from 'react-hook-form';
import {content} from '@/content/vi';
import {
  FormErrorBanner,
  FormPasswordField,
  FormTextField,
  UNDERLINE_FIELD,
} from '@/shared/components/form';
import {useFormSubmit} from '@/shared/hooks/useFormSubmit';
import {LOGIN_DEFAULTS, loginSchema, type LoginFormValues} from '../model/schemas';

const FIELDS = ['email', 'password'] as const;

export interface LoginFormProps {
  onSubmit: (values: LoginFormValues) => Promise<unknown>;
  forgotPasswordHref: string;
}

export function LoginForm({onSubmit, forgotPasswordHref}: LoginFormProps) {
  const {fields} = content.auth;
  const copy = content.auth.login;
  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: LOGIN_DEFAULTS,
  });
  const {submit, formError, isSubmitting} = useFormSubmit(form, onSubmit, {
    fields: FIELDS,
    codeMessages: copy.errors,
  });

  return (
    <form noValidate onSubmit={submit}>
      <VStack gap={5}>
        <FormErrorBanner message={formError} />
        <FormTextField
          control={form.control}
          name="email"
          type="email"
          label={fields.email}
          size="lg"
          controlClassName={UNDERLINE_FIELD}
          autoComplete="username"
          inputMode="email"
          autoCapitalize="none"
          hasSpellCheck={false}
          hasAutoFocus
        />
        <VStack gap={2}>
          <FormPasswordField
            control={form.control}
            name="password"
            label={fields.password}
            size="lg"
            isUnderlined
            autoComplete="current-password"
          />
          <HStack>
            <Link href={forgotPasswordHref} type="supporting" color="secondary">
              {copy.forgotPassword}
            </Link>
          </HStack>
        </VStack>
        <Button
          type="submit"
          variant="primary"
          size="lg"
          width="100%"
          className="h-14 rounded-full font-bold"
          label={copy.submit}
          isLoading={isSubmitting}
        />
      </VStack>
    </form>
  );
}
