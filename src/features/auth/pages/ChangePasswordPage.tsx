import {content} from '@/content/vi';
import {Page, UnderConstruction} from '@/shared/components';

/** TODO(design): change password form (current, new, confirm). */
export default function ChangePasswordPage() {
  const copy = content.auth.changePassword;
  return (
    <Page title={copy.pageTitle} description={copy.description} width="readable">
      <UnderConstruction />
    </Page>
  );
}
