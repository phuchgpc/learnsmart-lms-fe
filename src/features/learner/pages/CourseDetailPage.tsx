import {useId} from 'react';
import {VStack} from '@astryxdesign/core/VStack';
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
  SectionHeader,
} from '@/shared/components';
import {useNotify} from '@/shared/hooks/useNotify';
import {useTopBarBreadcrumbs} from '@/shared/layouts/topBarCrumbs';
import {useCourse, useDownloadCertificate, useLearningPaths} from '../api/queries';
import {CourseHero} from '../components/CourseHero';
import {CourseOutline} from '../components/CourseOutline';
import {countLessons, nextLesson} from '../model/progress';

/** B3 — course overview: what it covers, progress, its modules → lessons, and the certificate. */
export default function CourseDetailPage() {
  const {courseId = ''} = useParams();
  const copy = content.learner;
  const outlineId = useId();
  const {data: course, isPending, error, refetch} = useCourse(courseId);
  const download = useDownloadCertificate();
  const notify = useNotify();
  const {data: pathsData, isPending: isPathsPending} = useLearningPaths();
  usePageTitle(course?.title);

  // The top bar's breadcrumb: my courses › the learning path that holds this course (when it
  // belongs to one; the first, if several) › this course.
  const path = pathsData?.results.find(candidate =>
    candidate.courses.some(item => item.id === courseId),
  );
  useTopBarBreadcrumbs(
    course && !isPathsPending
      ? [
          {kind: 'home', label: copy.nav.dashboard, href: paths.home},
          ...(path
            ? [
                {
                  kind: 'learningPath' as const,
                  label: path.title,
                  href: paths.learningPath(path.id),
                },
              ]
            : []),
          {kind: 'course', label: course.title},
        ]
      : undefined,
  );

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
      <PageFrame width="wide">
        <ErrorState error={error} headingLevel={1} onRetry={() => void refetch()} />
      </PageFrame>
    );
  }

  const start = nextLesson(course);
  const counts = countLessons(course);
  const lessonHref = (lesson: {id: string}) => paths.lesson(course.id, lesson.id);

  return (
    <PageFrame width="wide" gap={10}>
      <CourseHero
        course={course}
        startHref={start && lessonHref(start)}
        isDownloadingCertificate={download.isPending}
        onDownloadCertificate={() =>
          course.certificate &&
          download.mutate(
            {
              certificateId: course.certificate.id,
              filename: copy.certificates.filename(course.title),
            },
            {onError: notify.error},
          )
        }
      />

      <VStack as="section" gap={4} aria-labelledby={outlineId}>
        <SectionHeader
          id={outlineId}
          title={copy.course.outline}
          meta={`${copy.course.modules(counts.modules)} · ${copy.course.lessons(counts.lessons)}`}
        />
        <CourseOutline course={course} lessonHref={lessonHref} />
      </VStack>
    </PageFrame>
  );
}
