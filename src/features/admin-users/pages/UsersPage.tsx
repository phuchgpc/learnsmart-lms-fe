import {content} from '@/content/vi';
import {Page, UnderConstruction} from '@/shared/components';

/** TODO(design): users table: add, edit, lock/unlock, delete (item 20). */
export default function UsersPage() {
  const copy = content.admin.users;
  return (
    <Page title={copy.pageTitle} description={copy.description}>
      <UnderConstruction />
    </Page>
  );
}
