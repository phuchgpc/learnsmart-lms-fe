import {Heading} from '@astryxdesign/core/Heading';
import {HStack} from '@astryxdesign/core/HStack';
import {IconButton} from '@astryxdesign/core/IconButton';
import {Link} from '@astryxdesign/core/Link';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {Maximize} from 'lucide-react';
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
import {useFullscreen} from '@/shared/hooks/useFullscreen';
import {LearningLayout} from '@/shared/layouts/LearningLayout';
import {useCourse, useLesson} from '../api/queries';
import {LESSON_KINDS} from '../config/lessonKinds';
import {CourseOutline} from '../components/CourseOutline';
import {LessonContent} from '../components/LessonContent';
import {LessonPager} from '../components/LessonPager';
import {PlayerFrame} from '../components/LessonPlayer';
import {useCompletionNotice} from '../hooks/useCompletionNotice';
import {lessonNeighbours} from '../model/progress';

/**
 * B4 — lesson page: course table of contents + a player that fills the rest of the screen
 * (HLS video or SCORM; surveys come in phase 3). Progress comes back from the player, so the
 * status here and in the outline updates while learning.
 */
export default function LessonPage() {
  const {courseId = '', lessonId = ''} = useParams();
  const copy = content.learner;
  const {data: course, isPending, error, refetch} = useCourse(courseId);
  const lessonQuery = useLesson(lessonId);
  const lessonStatus = lessonQuery.data?.status;
  useCompletionNotice(lessonId, lessonStatus, copy.lesson.completedToast);
  const {
    ref: playerRef,
    isSupported: canFullscreen,
    toggle: toggleFullscreen,
  } = useFullscreen<HTMLDivElement>();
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
      header={
        <VStack gap={1}>
          <HStack gap={3} vAlign="center" wrap="wrap">
            <Text type="label" color="secondary">
              {current.moduleTitle}
            </Text>
            <HStack gap={1.5} vAlign="center">
              <AppIcon icon={LESSON_KINDS[current.kind].icon} size="sm" color="secondary" />
              <Text type="label" color="secondary">
                {LESSON_KINDS[current.kind].label}
              </Text>
            </HStack>
            <StatusBadge status={lessonStatus ?? current.status} />
          </HStack>
          <Heading level={1} weight="bold" textWrap="balance">
            {current.title}
          </Heading>
        </VStack>
      }
      actions={
        <HStack gap={2} vAlign="center" wrap="wrap">
          {canFullscreen && (
            <IconButton
              variant="ghost"
              label={copy.lesson.fullscreen}
              tooltip={copy.lesson.fullscreen}
              icon={<AppIcon icon={Maximize} />}
              onClick={toggleFullscreen}
            />
          )}
          <LessonPager
            previousHref={previous && lessonHref(previous)}
            nextHref={next && lessonHref(next)}
            courseHref={courseHref}
          />
        </HStack>
      }
    >
      <PlayerFrame ref={playerRef}>
        <LessonContent
          lesson={lessonQuery.data}
          isPending={lessonQuery.isPending}
          hasError={lessonQuery.isError}
          onRetry={() => void lessonQuery.refetch()}
        />
      </PlayerFrame>
    </LearningLayout>
  );
}
