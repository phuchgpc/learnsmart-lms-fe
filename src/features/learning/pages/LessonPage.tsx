import {Heading} from '@astryxdesign/core/Heading';
import {VStack} from '@astryxdesign/core/VStack';
import {content} from '@/content/vi';
import {PageHeader, UnderConstruction} from '@/shared/components';
import {LearningLayout} from '@/shared/layouts/LearningLayout';

/**
 * TODO(design): table of contents with lesson status + viewer
 * (HLS video / SCORM iframe / survey) and progress tracking — phase 2.
 */
export default function LessonPage() {
  const copy = content.learner.lesson;
  return (
    <LearningLayout
      toc={
        <VStack gap={3} padding={4}>
          <Heading level={2}>{copy.tocHeading}</Heading>
        </VStack>
      }
    >
      <VStack gap={6} padding={6}>
        <PageHeader title={copy.pageTitle} />
        <UnderConstruction />
      </VStack>
    </LearningLayout>
  );
}
