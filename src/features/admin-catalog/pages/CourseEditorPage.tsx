import {content} from '@/content/vi';
import {Page, UnderConstruction} from '@/shared/components';

/** TODO(design): section → lesson tree with ordering; video/SCORM/survey lessons; certificate template. */
export default function CourseEditorPage() {
  const copy = content.admin.courseEditor;
  return (
    <Page title={copy.pageTitle} description={copy.description}>
      <UnderConstruction />
    </Page>
  );
}
