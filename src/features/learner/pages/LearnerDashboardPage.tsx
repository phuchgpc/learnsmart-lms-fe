import {content} from '@/content/vi';
import {Page, UnderConstruction} from '@/shared/components';

/** TODO(design): learning paths (cover image) → assigned courses with status (SAD 1.1, item 3). */
export default function LearnerDashboardPage() {
  const copy = content.learner.dashboard;
  return (
    <Page title={copy.pageTitle} description={copy.description}>
      <UnderConstruction />
    </Page>
  );
}
