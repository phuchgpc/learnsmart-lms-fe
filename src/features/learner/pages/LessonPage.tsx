import {Badge} from '@astryxdesign/core/Badge';
import {Button} from '@astryxdesign/core/Button';
import {Heading} from '@astryxdesign/core/Heading';
import {HStack} from '@astryxdesign/core/HStack';
import {Link} from '@astryxdesign/core/Link';
import {VStack} from '@astryxdesign/core/VStack';
import {Lock} from 'lucide-react';
import {useParams, useSearchParams} from 'react-router';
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
import {lessonNeighbours, nextLesson} from '../model/progress';

/**
 * B4 — lesson page: course table of contents + the lesson: a player that fills the rest of the
 * screen (HLS video, SCORM) or a survey form. Progress comes back as the learner goes, so the
 * status here and in the outline updates while learning; finishing the course says so. Once the
 * lesson is completed, a full-width button pinned to the bottom goes on to the next lesson. The
 * group whose rules apply (`?group=`) travels with every lesson call and link.
 */
export default function LessonPage() {
  const {courseId = '', lessonId = ''} = useParams();
  const copy = content.learner;
  const [searchParams] = useSearchParams();
  const group = searchParams.get('group') ?? undefined;
  const {data: course, isPending, error, refetch} = useCourse(courseId, group);
  const lessonQuery = useLesson(lessonId, group);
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

  const lessonHref = (lesson: {id: string}) => paths.lesson(course.id, lesson.id, course.group_id);
  const isSurvey = current.kind === 'survey';
  const isCompleted = lessonStatus === 'completed' || current.status === 'completed';
  // 403 `lesson_locked`: an earlier required lesson is not completed (sequential group).
  const isLocked = hasErrorCode(lessonQuery.error, 'lesson_locked') || current.is_locked;
  const openLesson = nextLesson(course);
  const lessonCount = course.modules.reduce((sum, module) => sum + module.lessons.length, 0);

  return (
    <LearningLayout
      stage={isSurvey || isLocked ? 'document' : 'media'}
      // A one-lesson course has nothing to navigate: no contents, no toggle.
      toc={
        lessonCount > 1 ? (
          <VStack gap={4} padding={4}>
            <VStack gap={2}>
              <Link href={courseHref} type="label" weight="bold" color="primary">
                {course.title}
              </Link>
              <ProgressMeter
                label={copy.course.progressLabel(course.title)}
                value={course.percent}
              />
            </VStack>
            <CourseOutline
              course={course}
              lessonHref={lessonHref}
              currentLessonId={current.id}
              density="compact"
            />
          </VStack>
        ) : undefined
      }
      header={
        // One line: from 768px it sits in the top bar (a long title ends with "…", full on hover).
        <HStack gap={3} vAlign="center" className="min-w-0">
          <Heading level={3} weight="bold" maxLines={1}>
            {current.title}
          </Heading>
          {current.is_optional && <Badge variant="neutral" label={copy.lesson.optionalBadge} />}
        </HStack>
      }
      footer={
        isCompleted && <LessonPager nextHref={next && lessonHref(next)} courseHref={courseHref} />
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
        <PlayerFrame>
          <LessonContent
            lesson={lessonQuery.data}
            isPending={lessonQuery.isPending}
            hasError={lessonQuery.isError}
            onRetry={() => void lessonQuery.refetch()}
          />
        </PlayerFrame>
      )}
    </LearningLayout>
  );
}
