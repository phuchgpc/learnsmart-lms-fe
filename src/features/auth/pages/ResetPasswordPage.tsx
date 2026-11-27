import {Button} from '@astryxdesign/core/Button';
import {paths} from '@/app/router/paths';
import {content} from '@/content/vi';
import {authApi} from '../api/authApi';
import {useConfirmPasswordReset} from '../api/mutations';
import {EmailLinkPasswordFlow} from '../components/EmailLinkPasswordFlow';

/** A3 — `/reset-password?uid=…&token=…` from the reset email (integration doc §3). */
export default function ResetPasswordPage() {
  const copy = content.auth.resetPassword;
  const confirmReset = useConfirmPasswordReset();

  return (
    <EmailLinkPasswordFlow
      flow="reset-password"
      validate={authApi.validateResetLink}
      submit={(link, newPassword) => confirmReset.mutateAsync({link, newPassword})}
      invalidLinkCode="invalid_reset_link"
      copy={copy}
      invalidLinkAction={
        <Button
          variant="primary"
          size="lg"
          width="100%"
          href={paths.forgotPassword}
          label={copy.invalidLink.action}
        />
      }
    />
  );
}
