import {useId} from 'react';
import {Selector} from '@astryxdesign/core/Selector';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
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
  SectionHeader,
} from '@/shared/components';
import {useNotify} from '@/shared/hooks/useNotify';
import {useTopBarBreadcrumbs} from '@/shared/layouts/topBarCrumbs';
import {useCourse, useDownloadCertificate, useLearningPaths} from '../api/queries';
import {CourseHero} from '../components/CourseHero';
import {CourseOutline} from '../components/CourseOutline';
import {useCourseGroups} from '../hooks/useCourseGroups';
import {countLessons, nextLesson} from '../model/progress';

/** B3 — course overview: what it covers, progress, its modules → lessons, and the certificate. */
export default function CourseDetailPage() {
  const {courseId = ''} = useParams();
  const copy = content.learner;
  const outlineId = useId();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedGroup = searchParams.get('group') ?? undefined;
  const {data: course, isPending, error, refetch} = useCourse(courseId, selectedGroup);
  const courseGroups = useCourseGroups(courseId);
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
  // The group whose rules apply travels with every lesson link (lesson calls need it).
  const lessonHref = (lesson: {id: string}) => paths.lesson(course.id, lesson.id, course.group_id);

  return (
    <PageFrame width="wide" gap={10}>
      <VStack gap={6}>
        {courseGroups.length > 1 && (
          <VStack gap={1}>
            <Selector
              label={copy.course.groupSelectorLabel}
              options={courseGroups.map(group => ({value: group.id, label: group.name}))}
              value={course.group_id}
              onChange={value => {
                if (value) setSearchParams({group: value}, {replace: true});
              }}
              width={280}
            />
            <Text type="supporting" color="secondary">
              {copy.course.groupSelectorHint}
            </Text>
          </VStack>
        )}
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
      </VStack>

      <VStack as="section" gap={4} aria-labelledby={outlineId}>
        <SectionHeader
          id={outlineId}
          title={copy.course.outline}
          meta={`${copy.course.modules(counts.modules)} · ${copy.course.lessons(counts.lessons)}`}
        />
        {counts.optional > 0 && (
          <Text type="supporting" color="secondary">
            {copy.course.optionalHint}
          </Text>
        )}
        <CourseOutline course={course} lessonHref={lessonHref} />
      </VStack>
    </PageFrame>
  );
}
