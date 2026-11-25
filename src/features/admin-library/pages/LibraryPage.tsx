import {content} from '@/content/vi';
import {Page, UnderConstruction} from '@/shared/components';

/** TODO(design): uploaded videos and SCORM packages with filters (item 22). */
export default function LibraryPage() {
  const copy = content.admin.library;
  return (
    <Page title={copy.pageTitle} description={copy.description}>
      <UnderConstruction />
    </Page>
  );
}
