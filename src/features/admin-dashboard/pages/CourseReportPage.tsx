import {useId} from 'react';
import {HStack} from '@astryxdesign/core/HStack';
import {Selector} from '@astryxdesign/core/Selector';
import {StackItem} from '@astryxdesign/core/Stack';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {BookOpen, CircleCheck, CircleDot, Circle, Gauge, UsersRound} from 'lucide-react';
import {useParams} from 'react-router';
import {paths} from '@/app/router/paths';
import {usePageTitle} from '@/app/router/pageTitle';
import {features} from '@/config/features';
import {content} from '@/content/vi';
import {useCurrentGroup} from '@/features/admin-groups/hooks/useCurrentGroup';
import {hasErrorCode} from '@/lib/api/errors';
import {
  BackLink,
  CoverImage,
  ErrorState,
  LoadingState,
  NotFoundState,
  SectionHeader,
} from '@/shared/components';
import {ListEmpty, SearchField, StatGrid, TableFooter} from '@/shared/components/data';
import {useListParams} from '@/shared/hooks/useListParams';
import {isLearningStatus, LEARNING_STATUSES} from '@/shared/model/learningStatus';
import {useCourseLearners, useCourseReport} from '../api/queries';
import {CourseLearnersTable} from '../components/CourseLearnersTable';
import {LessonStatsTable} from '../components/LessonStatsTable';
import type {CourseReport} from '../model/types';

const FILTERS = ['q', 'status'] as const;
const ALL = 'all';
const copy = content.reports.courseReport;
const {fraction, meta} = content.reports;

function reportStats({progress, average_percent}: CourseReport) {
  const of = (count: number) => copy.stats.ofLearners(count, progress.total);
  return [
    {
      key: 'completed',
      label: copy.stats.completed,
      value: progress.completed,
      icon: CircleCheck,
      detail: of(progress.completed),
    },
    {
      key: 'in-progress',
      label: copy.stats.inProgress,
      value: progress.in_progress,
      icon: CircleDot,
      detail: of(progress.in_progress),
    },
    {
      key: 'not-started',
      label: copy.stats.notStarted,
      value: progress.not_started,
      icon: Circle,
      detail: of(progress.not_started),
    },
    {
      key: 'average',
      label: copy.stats.average,
      value: average_percent,
      unit: 'percent' as const,
      icon: Gauge,
    },
  ];
}

/** One course of the group: progress per lesson and per learner (group admin report). */
export default function CourseReportPage() {
  const group = useCurrentGroup();
  const {courseId = ''} = useParams();
  const headingId = useId();
  const lessonsId = useId();
  const learnersId = useId();

  const report = useCourseReport(group.id, courseId);
  const list = useListParams(FILTERS);
  const status = isLearningStatus(list.filters.status) ? list.filters.status : undefined;
  const learners = useCourseLearners(group.id, courseId, {
    search: list.filters.q,
    status,
    page: list.page,
    pageSize: list.pageSize,
  });
  usePageTitle(report.data && meta(report.data.course.title, group.name));

  const back = <BackLink href={paths.admin.groupCourses(group.id)} label={copy.back} />;

  if (report.isPending) return <LoadingState />;
  if (hasErrorCode(report.error, 'group_course_not_found')) {
    return (
      <NotFoundState
        headingLevel={2}
        title={copy.notFound.title}
        description={copy.notFound.description}
        backHref={paths.admin.groupCourses(group.id)}
        backLabel={copy.back}
      />
    );
  }
  if (report.error) {
    return (
      <ErrorState error={report.error} headingLevel={2} onRetry={() => void report.refetch()} />
    );
  }

  const {course, progress, lessons} = report.data;
  return (
    <VStack as="section" gap={8} aria-labelledby={headingId}>
      <VStack gap={4}>
        <HStack>{back}</HStack>
        <HStack gap={4} vAlign="center" wrap="wrap">
          <StackItem className="w-28 shrink-0">
            <CoverImage src={course.thumbnail_url} fallbackIcon={BookOpen} />
          </StackItem>
          <VStack gap={1}>
            <Text type="supporting" color="secondary">
              {copy.eyebrow}
            </Text>
            <SectionHeader
              id={headingId}
              title={course.title}
              meta={meta(group.name, copy.stats.learners(progress.total))}
            />
          </VStack>
        </HStack>
        <StatGrid stats={reportStats(report.data)} max={4} />
        <Text type="supporting" color="secondary">
          {content.reports.scopeNote}
        </Text>
      </VStack>

      <VStack as="section" gap={4} aria-labelledby={lessonsId}>
        <SectionHeader
          id={lessonsId}
          level={3}
          title={copy.lessons.title}
          description={copy.lessons.description}
        />
        <LessonStatsTable
          lessons={lessons}
          learners={progress.total}
          surveyHref={lessonId => paths.admin.groupSurvey(group.id, lessonId)}
        />
      </VStack>

      <VStack as="section" gap={4} aria-labelledby={learnersId}>
        <SectionHeader
          id={learnersId}
          level={3}
          title={copy.learners.title}
          meta={learners.data && fraction(learners.data.count, progress.total)}
        />
        <HStack gap={3} wrap="wrap" vAlign="end">
          <SearchField
            label={copy.learners.searchLabel}
            placeholder={
              features.employeeCode
                ? copy.learners.searchPlaceholderWithCode
                : copy.learners.searchPlaceholder
            }
            value={list.filters.q}
            onChange={value => list.setFilter('q', value)}
          />
          <Selector
            label={copy.learners.statusLabel}
            isLabelHidden
            options={[
              {value: ALL, label: copy.learners.allStatuses},
              ...LEARNING_STATUSES.map(value => ({
                value,
                label: content.common.learningStatus[value],
              })),
            ]}
            value={status ?? ALL}
            onChange={value =>
              list.setFilter('status', value === ALL ? undefined : (value ?? undefined))
            }
            width={200}
          />
        </HStack>
        {learners.isPending ? (
          <LoadingState />
        ) : learners.error ? (
          <ErrorState error={learners.error} onRetry={() => void learners.refetch()} />
        ) : (
          <VStack gap={4}>
            <CourseLearnersTable
              rows={learners.data.results}
              learnerHref={learnerId => paths.admin.groupLearner(group.id, learnerId)}
              emptyState={
                <ListEmpty
                  icon={UsersRound}
                  isFiltered={Boolean(list.filters.q || status)}
                  empty={copy.learners.empty}
                  noResults={copy.learners.noResults}
                  onClear={list.clearFilters}
                />
              }
            />
            <TableFooter
              page={list.page}
              pageSize={list.pageSize}
              totalItems={learners.data.count}
              onPageChange={list.setPage}
            />
          </VStack>
        )}
      </VStack>
    </VStack>
  );
}
