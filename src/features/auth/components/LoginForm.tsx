import {Banner} from '@astryxdesign/core/Banner';
import {Button} from '@astryxdesign/core/Button';
import {TextInput} from '@astryxdesign/core/TextInput';
import {VStack} from '@astryxdesign/core/VStack';
import {zodResolver} from '@hookform/resolvers/zod';
import {Controller, useForm} from 'react-hook-form';
import {content} from '@/content/vi';
import {useApiFormErrors} from '@/shared/hooks/useApiFormErrors';
import {LOGIN_DEFAULT_VALUES, loginSchema, type LoginFormValues} from '../model/loginSchema';

const FIELD_NAMES = ['email', 'password'] as const;

export interface LoginFormProps {
  onSubmit: (values: LoginFormValues) => Promise<unknown>;
}

/** Email + password form. Validation and API error mapping live here; the page binds onSubmit. */
export function LoginForm({onSubmit}: LoginFormProps) {
  const copy = content.auth.login;
  const {
    control,
    handleSubmit,
    setError,
    formState: {isSubmitting},
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: LOGIN_DEFAULT_VALUES,
  });
  const {formError, handleError, clearFormError} = useApiFormErrors(setError, FIELD_NAMES);

  const submit = handleSubmit(async values => {
    clearFormError();
    try {
      await onSubmit(values);
    } catch (error) {
      handleError(error);
    }
  });

  return (
    <form noValidate onSubmit={submit}>
      <VStack gap={4}>
        {formError && (
          <Banner
            status="error"
            title={copy.failedTitle}
            description={formError}
            collapsible={false}
          />
        )}
        <Controller
          control={control}
          name="email"
          render={({field, fieldState}) => (
            <TextInput
              type="email"
              label={copy.emailLabel}
              placeholder={copy.emailPlaceholder}
              autoComplete="username"
              inputMode="email"
              autoCapitalize="none"
              hasSpellCheck={false}
              hasAutoFocus
              isRequired
              htmlName={field.name}
              value={field.value}
              onChange={field.onChange}
              status={fieldState.error && {type: 'error', message: fieldState.error.message}}
            />
          )}
        />
        <Controller
          control={control}
          name="password"
          render={({field, fieldState}) => (
            <TextInput
              type="password"
              label={copy.passwordLabel}
              autoComplete="current-password"
              isRequired
              htmlName={field.name}
              value={field.value}
              onChange={field.onChange}
              status={fieldState.error && {type: 'error', message: fieldState.error.message}}
            />
          )}
        />
        <Button
          type="submit"
          variant="primary"
          label={copy.submit}
          isLoading={isSubmitting}
          width="100%"
        />
      </VStack>
    </form>
  );
}
