import {content} from '@/content/vi';
import {Page, UnderConstruction} from '@/shared/components';

/** TODO(design): courses table (item 21). */
export default function CoursesPage() {
  const copy = content.admin.courses;
  return (
    <Page title={copy.pageTitle} description={copy.description}>
      <UnderConstruction />
    </Page>
  );
}
