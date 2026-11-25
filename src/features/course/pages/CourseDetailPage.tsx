import {content} from '@/content/vi';
import {Page, UnderConstruction} from '@/shared/components';

/** TODO(design): course info, progress, section/lesson outline, certificate download. */
export default function CourseDetailPage() {
  const copy = content.learner.course;
  return (
    <Page title={copy.pageTitle} description={copy.description}>
      <UnderConstruction />
    </Page>
  );
}
