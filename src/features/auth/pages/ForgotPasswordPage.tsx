import {useState} from 'react';
import {MailCheck} from 'lucide-react';
import {content} from '@/content/vi';
import {useRequestPasswordReset} from '../api/mutations';
import {AuthPanel} from '../components/AuthPanel';
import {BackToLoginLink} from '../components/BackToLoginLink';
import {ForgotPasswordForm} from '../components/ForgotPasswordForm';
import type {ForgotPasswordFormValues} from '../model/schemas';

/** A2 — request a reset link, then confirm it was sent. */
export default function ForgotPasswordPage() {
  const copy = content.auth.forgotPassword;
  const requestReset = useRequestPasswordReset();
  const [sentTo, setSentTo] = useState<string | null>(null);

  const handleSubmit = async ({email}: ForgotPasswordFormValues) => {
    await requestReset.mutateAsync(email);
    setSentTo(email);
  };

  if (sentTo) {
    return (
      <AuthPanel
        icon={MailCheck}
        title={copy.sent.heading}
        description={copy.sent.description(sentTo)}
        footer={<BackToLoginLink />}
      />
    );
  }

  return (
    <AuthPanel title={copy.heading} description={copy.description} footer={<BackToLoginLink />}>
      <ForgotPasswordForm onSubmit={handleSubmit} />
    </AuthPanel>
  );
}
