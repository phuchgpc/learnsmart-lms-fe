import {content} from '@/content/vi';
import {Page, UnderConstruction} from '@/shared/components';

/** TODO(design): members, group admins, assigned learning paths. */
export default function GroupDetailPage() {
  const copy = content.admin.groupDetail;
  return (
    <Page title={copy.pageTitle} description={copy.description}>
      <UnderConstruction />
    </Page>
  );
}
