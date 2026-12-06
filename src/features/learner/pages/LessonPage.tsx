import {Badge} from '@astryxdesign/core/Badge';
import {Heading} from '@astryxdesign/core/Heading';
import {HStack} from '@astryxdesign/core/HStack';
import {IconButton} from '@astryxdesign/core/IconButton';
import {Link} from '@astryxdesign/core/Link';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {Button} from '@astryxdesign/core/Button';
import {Lock, Maximize} from 'lucide-react';
import {useParams, useSearchParams} from 'react-router';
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
  StateMessage,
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
import {SurveyLessonContent} from '../components/SurveyLesson';
import {useCompletionNotice} from '../hooks/useCompletionNotice';
import {lessonNeighbours, nextLesson} from '../model/progress';

/**
 * B4 — lesson page: course table of contents + the lesson: a player that fills the rest of the
 * screen (HLS video, SCORM) or a survey form. Progress comes back as the learner goes, so the
 * status here and in the outline updates while learning; finishing the course says so.
 */
export default function LessonPage() {
  const {courseId = '', lessonId = ''} = useParams();
  const copy = content.learner;
  const [searchParams] = useSearchParams();
  const group = searchParams.get('group') ?? undefined;
  const {data: course, isPending, error, refetch} = useCourse(courseId, group);
  const lessonQuery = useLesson(lessonId, group);
  const lessonStatus = lessonQuery.data?.status;
  useCompletionNotice(lessonId, lessonStatus, copy.lesson.completedToast);
  useCompletionNotice(courseId, course?.status, copy.lesson.courseCompletedToast);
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

  const lessonHref = (lesson: {id: string}) => paths.lesson(course.id, lesson.id, course.group_id);
  const isSurvey = current.kind === 'survey';
  // 403 `lesson_locked`: an earlier required lesson is not completed (sequential group).
  const isLocked = hasErrorCode(lessonQuery.error, 'lesson_locked') || current.is_locked;
  const openLesson = nextLesson(course);

  return (
    <LearningLayout
      stage={isSurvey ? 'document' : 'media'}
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
            {current.is_optional && <Badge variant="neutral" label={copy.lesson.optionalBadge} />}
          </HStack>
          <Heading level={1} weight="bold" textWrap="balance">
            {current.title}
          </Heading>
        </VStack>
      }
      actions={
        <HStack gap={2} vAlign="center" wrap="wrap">
          {canFullscreen && !isSurvey && (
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
      {isLocked ? (
        <StateMessage
          icon={Lock}
          headingLevel={2}
          title={copy.lesson.locked.title}
          description={copy.lesson.locked.description}
          actions={
            <>
              {openLesson && openLesson.id !== current.id && (
                <Button
                  variant="primary"
                  href={lessonHref(openLesson)}
                  label={copy.lesson.locked.openNext}
                />
              )}
              <Button variant="secondary" href={courseHref} label={copy.lesson.backToCourse} />
            </>
          }
        />
      ) : isSurvey ? (
        <SurveyLessonContent
          lesson={lessonQuery.data}
          isPending={lessonQuery.isPending}
          error={lessonQuery.error}
          onRetry={() => void lessonQuery.refetch()}
        />
      ) : (
        <VStack gap={3}>
          {lessonQuery.data?.kind === 'scorm' && lessonQuery.data.scorm ? (
            <ProgressMeter
              label={content.learner.lesson.scormProgressLabel(lessonQuery.data.title)}
              value={lessonQuery.data.scorm.percent}
            />
          ) : null}
          <PlayerFrame ref={playerRef}>
            <LessonContent
              lesson={lessonQuery.data}
              isPending={lessonQuery.isPending}
              hasError={lessonQuery.isError}
              onRetry={() => void lessonQuery.refetch()}
            />
          </PlayerFrame>
        </VStack>
      )}
    </LearningLayout>
  );
}
