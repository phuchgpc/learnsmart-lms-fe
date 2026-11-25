import {content} from '@/content/vi';
import {Page, UnderConstruction} from '@/shared/components';

/** TODO(design): staff accounts and module permissions — Master admin only (item 19). */
export default function StaffPage() {
  const copy = content.admin.staff;
  return (
    <Page title={copy.pageTitle} description={copy.description}>
      <UnderConstruction />
    </Page>
  );
}
