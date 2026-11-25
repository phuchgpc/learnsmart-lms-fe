import {content} from '@/content/vi';
import {Page, UnderConstruction} from '@/shared/components';

/** TODO(design): learning paths with ordered courses (item 21). */
export default function LearningPathsPage() {
  const copy = content.admin.learningPaths;
  return (
    <Page title={copy.pageTitle} description={copy.description}>
      <UnderConstruction />
    </Page>
  );
}
