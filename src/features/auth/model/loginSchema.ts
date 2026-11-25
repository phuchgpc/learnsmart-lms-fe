import {z} from 'zod';
import {content} from '@/content/vi';

const messages = content.auth.login.validation;

export const loginSchema = z.object({
  email: z.string().trim().min(1, messages.emailRequired).pipe(z.email(messages.emailInvalid)),
  password: z.string().min(1, messages.passwordRequired),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const LOGIN_DEFAULT_VALUES: LoginFormValues = {email: '', password: ''};
