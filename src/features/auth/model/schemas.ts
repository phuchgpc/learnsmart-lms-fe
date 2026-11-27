import {z} from 'zod';
import {content} from '@/content/vi';

const messages = content.auth.validation;

const email = z.string().trim().min(1, messages.emailRequired).pipe(z.email(messages.emailInvalid));

/**
 * Password rules live on the backend (Django validators); its `errors.new_password`
 * messages are shown as is (integration doc §3.3). Client side only requires a value.
 * Never trim passwords.
 */
const newPassword = z.string().min(1, messages.passwordRequired);

/* Login ------------------------------------------------------------------ */

export const loginSchema = z.object({
  email,
  password: z.string().min(1, messages.passwordRequired),
});
export type LoginFormValues = z.infer<typeof loginSchema>;
export const LOGIN_DEFAULTS: LoginFormValues = {email: '', password: ''};

/* Forgot password -------------------------------------------------------- */

export const forgotPasswordSchema = z.object({email});
export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;
export const FORGOT_PASSWORD_DEFAULTS: ForgotPasswordFormValues = {email: ''};

/* New password (reset link, first sign-in) ------------------------------- */

export const newPasswordSchema = z
  .object({newPassword, confirmPassword: z.string()})
  .refine(values => values.newPassword === values.confirmPassword, {
    message: messages.passwordMismatch,
    path: ['confirmPassword'],
  });
export type NewPasswordFormValues = z.infer<typeof newPasswordSchema>;
export const NEW_PASSWORD_DEFAULTS: NewPasswordFormValues = {newPassword: '', confirmPassword: ''};

/* Change password (signed in) -------------------------------------------- */

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, messages.passwordRequired),
    newPassword,
    confirmPassword: z.string(),
  })
  .refine(values => values.newPassword === values.confirmPassword, {
    message: messages.passwordMismatch,
    path: ['confirmPassword'],
  })
  .refine(values => values.newPassword !== values.currentPassword, {
    message: messages.passwordUnchanged,
    path: ['newPassword'],
  });
export type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>;
export const CHANGE_PASSWORD_DEFAULTS: ChangePasswordFormValues = {
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
};
