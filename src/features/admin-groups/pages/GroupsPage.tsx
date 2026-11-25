import {content} from '@/content/vi';
import {Page, UnderConstruction} from '@/shared/components';

/** TODO(design): groups table with cover image; naming [Customer]_[Unit]_[Class]. */
export default function GroupsPage() {
  const copy = content.admin.groups;
  return (
    <Page title={copy.pageTitle} description={copy.description}>
      <UnderConstruction />
    </Page>
  );
}
