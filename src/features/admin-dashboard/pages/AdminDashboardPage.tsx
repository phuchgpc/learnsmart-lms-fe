import {useId} from 'react';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {Selector} from '@astryxdesign/core/Selector';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {
  Armchair,
  Award,
  BookOpen,
  CircleCheck,
  CircleDot,
  ClipboardList,
  UsersRound,
} from 'lucide-react';
import {paths} from '@/app/router/paths';
import {content} from '@/content/vi';
import {useAdministeredGroups} from '@/features/admin-groups';
import {AppIcon, ErrorState, LoadingState, Page, SectionHeader} from '@/shared/components';
import {StatGrid, type StatGridProps} from '@/shared/components/data';
import {useListParams} from '@/shared/hooks/useListParams';
import {useDashboard} from '../api/queries';
import {CourseStatsTable} from '../components/CourseStatsTable';
import {SurveyStatsTable} from '../components/SurveyStatsTable';
import {completionRate} from '../model/stats';
import type {Dashboard} from '../model/types';

const FILTERS = ['group'] as const;
const ALL = 'all';
const copy = content.reports.dashboard;

/** Headline numbers; the tiles open the learner list of a single group. */
function dashboardStats(dashboard: Dashboard, groupId?: string): StatGridProps['stats'] {
  const {learners, progress, seats} = dashboard;
  const learnersHref = groupId ? paths.admin.groupLearners(groupId) : paths.admin.groups;
  return [
    {
      key: 'learners',
      label: copy.stats.learners,
      value: learners.active,
      icon: UsersRound,
      href: learnersHref,
      detail: copy.stats.learnersDetail(learners.pending, learners.blocked),
    },
    {
      key: 'completion',
      label: copy.stats.completion,
      value: completionRate(progress),
      unit: 'percent',
      icon: CircleCheck,
      detail: copy.stats.completionDetail(progress.completed, progress.total),
    },
    {
      key: 'in-progress',
      label: copy.stats.inProgress,
      value: progress.in_progress,
      icon: CircleDot,
      detail: copy.stats.inProgressDetail(progress.not_started),
    },
    {
      key: 'certificates',
      label: copy.stats.certificates,
      value: dashboard.certificates,
      icon: Award,
    },
    {
      key: 'surveys',
      label: copy.stats.surveyResponses,
      value: dashboard.survey_responses,
      icon: ClipboardList,
    },
    {
      key: 'seats',
      label: copy.stats.seatsLeft,
      value: Math.max(seats.limit - seats.used, 0),
      icon: Armchair,
      href: learnersHref,
      detail: copy.stats.seatsDetail(seats.used, seats.limit),
    },
  ];
}

/** Group admin home: learning progress across the groups they manage, or one of them. */
export default function AdminDashboardPage() {
  const coursesId = useId();
  const surveysId = useId();
  const list = useListParams(FILTERS);
  const groups = useAdministeredGroups();
  const groupId = groups.some(group => group.id === list.filters.group)
    ? list.filters.group
    : undefined;
  const dashboard = useDashboard({group: groupId});
  const hasGroupColumn = !groupId && (dashboard.data?.groups.length ?? 0) > 1;

  const groupFilter = groups.length > 1 && (
    <Selector
      label={copy.groupFilterLabel}
      isLabelHidden
      options={[
        {value: ALL, label: copy.allGroups},
        ...groups.map(group => ({value: group.id, label: group.name})),
      ]}
      value={groupId ?? ALL}
      onChange={value => list.setFilter('group', value === ALL ? undefined : (value ?? undefined))}
      width={220}
    />
  );

  return (
    <Page title={copy.pageTitle} description={copy.description} actions={groupFilter} gap={8}>
      {dashboard.isPending ? (
        <LoadingState />
      ) : dashboard.error ? (
        <ErrorState error={dashboard.error} onRetry={() => void dashboard.refetch()} />
      ) : (
        <>
          <VStack gap={3}>
            <StatGrid stats={dashboardStats(dashboard.data, groupId)} />
            <Text type="supporting" color="secondary">
              {content.reports.meta(content.reports.scopeNote, copy.enrollmentNote)}
            </Text>
          </VStack>

          <VStack as="section" gap={4} aria-labelledby={coursesId}>
            <SectionHeader
              id={coursesId}
              title={copy.courses.title}
              description={copy.courses.description}
            />
            <CourseStatsTable
              rows={dashboard.data.courses}
              hasGroupColumn={hasGroupColumn}
              emptyState={
                <EmptyState
                  isCompact
                  headingLevel={3}
                  icon={<AppIcon icon={BookOpen} size="lg" />}
                  title={copy.courses.empty.title}
                  description={copy.courses.empty.description}
                />
              }
            />
          </VStack>

          <VStack as="section" gap={4} aria-labelledby={surveysId}>
            <SectionHeader
              id={surveysId}
              title={copy.surveys.title}
              description={copy.surveys.description}
            />
            <SurveyStatsTable
              rows={dashboard.data.surveys}
              hasGroupColumn={hasGroupColumn}
              emptyState={
                <EmptyState
                  isCompact
                  headingLevel={3}
                  icon={<AppIcon icon={ClipboardList} size="lg" />}
                  title={copy.surveys.empty.title}
                  description={copy.surveys.empty.description}
                />
              }
            />
          </VStack>
        </>
      )}
    </Page>
  );
}
