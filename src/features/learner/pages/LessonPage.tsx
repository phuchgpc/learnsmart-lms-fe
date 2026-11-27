import {Heading} from '@astryxdesign/core/Heading';
import {HStack} from '@astryxdesign/core/HStack';
import {Link} from '@astryxdesign/core/Link';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {useParams} from 'react-router';
import {paths} from '@/app/router/paths';
import {usePageTitle} from '@/app/router/pageTitle';
import {content} from '@/content/vi';
import {hasErrorCode} from '@/lib/api/errors';
import {
  AppIcon,
  ErrorState,
  LoadingState,
  NotFoundState,
  PageFrame,
  ProgressMeter,
  StatusBadge,
} from '@/shared/components';
import {LearningLayout} from '@/shared/layouts/LearningLayout';
import {useCourse} from '../api/queries';
import {LESSON_KINDS} from '../config/lessonKinds';
import {CourseOutline} from '../components/CourseOutline';
import {LessonPager} from '../components/LessonPager';
import {LessonViewerPlaceholder} from '../components/LessonViewerPlaceholder';
import {lessonNeighbours} from '../model/progress';

/**
 * B4 — lesson page: course table of contents + lesson viewer.
 * TODO(phase 2): HLS video / SCORM / survey players and progress tracking (no API yet).
 */
export default function LessonPage() {
  const {courseId = '', lessonId = ''} = useParams();
  const copy = content.learner;
  const {data: course, isPending, error, refetch} = useCourse(courseId);
  const {current, previous, next} = course
    ? lessonNeighbours(course, lessonId)
    : {current: undefined, previous: undefined, next: undefined};
  usePageTitle(current?.title);

  if (isPending) return <LoadingState />;
  if (hasErrorCode(error, 'course_not_found')) {
    return (
      <NotFoundState
        title={copy.course.notFound.title}
        description={copy.course.notFound.description}
        backHref={paths.home}
      />
    );
  }
  if (error || !course) {
    return (
      <PageFrame>
        <ErrorState error={error} headingLevel={1} onRetry={() => void refetch()} />
      </PageFrame>
    );
  }
  const courseHref = paths.course(course.id);
  if (!current) {
    return (
      <NotFoundState
        title={copy.lesson.notFound.title}
        description={copy.lesson.notFound.description}
        backHref={courseHref}
        backLabel={copy.lesson.backToCourse}
      />
    );
  }

  const lessonHref = (lesson: {id: string}) => paths.lesson(course.id, lesson.id);

  return (
    <LearningLayout
      toc={
        <VStack gap={4} padding={4}>
          <VStack gap={2}>
            <Link href={courseHref} type="label" weight="bold" color="primary">
              {course.title}
            </Link>
            <ProgressMeter label={copy.course.progressLabel(course.title)} value={course.percent} />
          </VStack>
          <CourseOutline
            course={course}
            lessonHref={lessonHref}
            currentLessonId={current.id}
            density="compact"
          />
        </VStack>
      }
    >
      <PageFrame width="readable" gap={6}>
        <VStack gap={3}>
          <Text type="label" color="secondary">
            {current.moduleTitle}
          </Text>
          <Heading level={1} type="display-2" weight="bold" textWrap="balance">
            {current.title}
          </Heading>
          <HStack gap={3} vAlign="center" wrap="wrap">
            <HStack gap={1.5} vAlign="center">
              <AppIcon icon={LESSON_KINDS[current.kind].icon} size="sm" color="secondary" />
              <Text color="secondary">{LESSON_KINDS[current.kind].label}</Text>
            </HStack>
            <StatusBadge status={current.status} />
          </HStack>
        </VStack>
        <LessonViewerPlaceholder kind={current.kind} />
        <LessonPager
          previousHref={previous && lessonHref(previous)}
          nextHref={next && lessonHref(next)}
          courseHref={courseHref}
        />
      </PageFrame>
    </LearningLayout>
  );
}
