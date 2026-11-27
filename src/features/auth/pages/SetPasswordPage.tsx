import {content} from '@/content/vi';
import {authApi} from '../api/authApi';
import {useAcceptInvitation} from '../api/mutations';
import {EmailLinkPasswordFlow} from '../components/EmailLinkPasswordFlow';

/**
 * A5 — `/set-password?uid=…&token=…` from the invitation email (integration doc §5):
 * a new learner sets a first password, then signs in.
 */
export default function SetPasswordPage() {
  const acceptInvitation = useAcceptInvitation();

  return (
    <EmailLinkPasswordFlow
      flow="invitation"
      validate={authApi.validateInvitation}
      submit={(link, newPassword) => acceptInvitation.mutateAsync({link, newPassword})}
      invalidLinkCode="invalid_invitation_link"
      copy={content.auth.setPassword}
    />
  );
}
