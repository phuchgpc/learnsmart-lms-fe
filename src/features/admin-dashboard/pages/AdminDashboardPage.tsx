import {content} from '@/content/vi';
import {Page, UnderConstruction} from '@/shared/components';

/** TODO(design): stats scoped by role: system / groups / courses (item 18). */
export default function AdminDashboardPage() {
  const copy = content.admin.dashboard;
  return (
    <Page title={copy.pageTitle} description={copy.description}>
      <UnderConstruction />
    </Page>
  );
}
