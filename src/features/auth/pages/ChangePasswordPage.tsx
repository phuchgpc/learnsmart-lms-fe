import {useToast} from '@astryxdesign/core/Toast';
import {content} from '@/content/vi';
import {Page} from '@/shared/components/Page';
import {useChangePassword} from '../api/mutations';
import {ChangePasswordForm} from '../components/ChangePasswordForm';
import type {ChangePasswordFormValues} from '../model/schemas';

/** A4 — signed-in password change (learner and admin areas). */
export default function ChangePasswordPage() {
  const copy = content.auth.changePassword;
  const changePassword = useChangePassword();
  const showToast = useToast();

  const handleSubmit = async ({currentPassword, newPassword}: ChangePasswordFormValues) => {
    await changePassword.mutateAsync({currentPassword, newPassword});
    showToast({body: copy.success, uniqueID: 'password-changed'});
  };

  return (
    <Page title={copy.pageTitle} width="readable">
      <ChangePasswordForm onSubmit={handleSubmit} />
    </Page>
  );
}
