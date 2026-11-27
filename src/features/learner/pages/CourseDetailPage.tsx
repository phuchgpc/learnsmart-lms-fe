import {useId} from 'react';
import {Breadcrumbs, BreadcrumbItem} from '@astryxdesign/core/Breadcrumbs';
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
import {useCourse} from '../api/queries';
import {CourseHero} from '../components/CourseHero';
import {CourseOutline} from '../components/CourseOutline';
import {countLessons, nextLesson} from '../model/progress';

/** B3 — course overview: what it covers, progress, and its modules → lessons. */
export default function CourseDetailPage() {
  const {courseId = ''} = useParams();
  const copy = content.learner;
  const outlineId = useId();
  const {data: course, isPending, error, refetch} = useCourse(courseId);
  usePageTitle(course?.title);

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
      <VStack gap={6}>
        <Breadcrumbs label={copy.course.breadcrumbLabel}>
          <BreadcrumbItem href={paths.home}>{copy.nav.dashboard}</BreadcrumbItem>
          <BreadcrumbItem isCurrent>{course.title}</BreadcrumbItem>
        </Breadcrumbs>
        <CourseHero course={course} startHref={start && lessonHref(start)} />
      </VStack>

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
