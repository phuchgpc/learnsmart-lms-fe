import {Heading} from '@astryxdesign/core/Heading';
import {Button} from '@astryxdesign/core/Button';
import {Link} from '@astryxdesign/core/Link';
import {VStack} from '@astryxdesign/core/VStack';
import {Lock} from 'lucide-react';
import {useParams} from 'react-router';
import {paths} from '@/app/router/paths';
import {usePageTitle} from '@/app/router/pageTitle';
import {content} from '@/content/vi';
import {hasErrorCode} from '@/lib/api/errors';
import {
  ErrorState,
  LoadingState,
  NotFoundState,
  PageFrame,
  ProgressMeter,
  StateMessage,
} from '@/shared/components';
import {useFireworks} from '@/shared/hooks/useFireworks';
import {LearningLayout} from '@/shared/layouts/LearningLayout';
import {FIREWORKS_MS} from '@/shared/motion/fireworks';
import {useCourse, useLesson} from '../api/queries';
import {CourseOutline} from '../components/CourseOutline';
import {LessonContent} from '../components/LessonContent';
import {LessonPager} from '../components/LessonPager';
import {PlayerFrame} from '../components/LessonPlayer';
import {SurveyLessonContent} from '../components/SurveyLesson';
import {useCompletionNotice} from '../hooks/useCompletionNotice';
import {lockedLessonIds} from '../model/access';
import {lessonNeighbours} from '../model/progress';

/**
 * B4 — lesson page: course table of contents + the lesson: a player that fills the rest of the
 * screen (HLS video, SCORM) or a survey form. Progress comes back as the learner goes, so the
 * status here and in the outline updates while learning; finishing the course says so. Once the
 * lesson is completed, a full-width button pinned to the bottom goes on to the next lesson.
 */

export default function LessonPage() {
  const {courseId = '', lessonId = ''} = useParams();
  const copy = content.learner;
  const {data: course, isPending, error, refetch} = useCourse(courseId);
  const lessonQuery = useLesson(lessonId);
  const lessonStatus = lessonQuery.data?.status;
  // Finishing a lesson sets off fireworks over the screen; finishing the whole course, a longer show.
  const fireworks = useFireworks();
  useCompletionNotice(lessonId, lessonStatus, copy.lesson.completedToast, () =>
    fireworks(FIREWORKS_MS.lesson),
  );
  useCompletionNotice(courseId, course?.status, copy.lesson.courseCompletedToast, () =>
    fireworks(FIREWORKS_MS.course),
  );
  const {current, next} = course
    ? lessonNeighbours(course, lessonId)
    : {current: undefined, next: undefined};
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

  // A lesson of a sequential course that is not open yet (also when the API refuses it).
  if (lockedLessonIds(course).has(current.id) || hasErrorCode(lessonQuery.error, 'lesson_locked')) {
    return (
      <StateMessage
        icon={Lock}
        headingLevel={1}
        title={copy.lesson.locked.title}
        description={copy.lesson.locked.description}
        actions={<Button variant="primary" href={courseHref} label={copy.lesson.backToCourse} />}
      />
    );
  }

  const lessonHref = (lesson: {id: string}) => paths.lesson(course.id, lesson.id);
  const isSurvey = current.kind === 'survey';
  const isCompleted = lessonStatus === 'completed' || current.status === 'completed';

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
            isOnlyCompletedOpen={course.is_sequential}
          />
        </VStack>
      }
      header={
        <VStack gap={1}>
          <Heading level={3} weight="bold" textWrap="balance">
            {current.title}
          </Heading>
        </VStack>
      }
      footer={
        isCompleted && <LessonPager nextHref={next && lessonHref(next)} courseHref={courseHref} />
      }
    >
      {isSurvey ? (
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
          <PlayerFrame>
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
