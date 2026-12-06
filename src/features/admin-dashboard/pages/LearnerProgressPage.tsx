import {useId} from 'react';
import {HStack} from '@astryxdesign/core/HStack';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {Award, BookOpen, CircleCheck, CircleDot} from 'lucide-react';
import {useParams} from 'react-router';
import {paths} from '@/app/router/paths';
import {usePageTitle} from '@/app/router/pageTitle';
import {content} from '@/content/vi';
import {useCurrentGroup} from '@/features/admin-groups/hooks/useCurrentGroup';
import {LearnerStatusBadge} from '@/features/admin-users/components/LearnerStatusBadge';
import {hasErrorCode} from '@/lib/api/errors';
import {formatDate, formatDateTime} from '@/lib/format/date';
import {
  BackLink,
  ErrorState,
  LoadingState,
  NotFoundState,
  SectionHeader,
  StateMessage,
} from '@/shared/components';
import {StatGrid} from '@/shared/components/data';
import {learnerContact} from '@/shared/utils/learnerContact';
import {useLearnerProgress} from '../api/queries';
import {LearnerCoursesTable} from '../components/LearnerCoursesTable';
import type {LearnerCourse, LearnerProgress} from '../model/types';

const copy = content.reports.learnerProgress;
const {meta} = content.reports;

function learnerStats({summary}: LearnerProgress) {
  return [
    {key: 'courses', label: copy.stats.courses, value: summary.total, icon: BookOpen},
    {key: 'completed', label: copy.stats.completed, value: summary.completed, icon: CircleCheck},
    {key: 'in-progress', label: copy.stats.inProgress, value: summary.in_progress, icon: CircleDot},
    {key: 'certificates', label: copy.stats.certificates, value: summary.certificates, icon: Award},
  ];
}

/** One member of the group: their courses by learning path, with progress and certificates. */
export default function LearnerProgressPage() {
  const group = useCurrentGroup();
  const {learnerId = ''} = useParams();
  const headingId = useId();
  const sectionId = useId();
  const progress = useLearnerProgress(group.id, learnerId);
  usePageTitle(progress.data && meta(progress.data.learner.full_name, group.name));

  const backHref = paths.admin.groupLearners(group.id);
  if (progress.isPending) return <LoadingState />;
  if (hasErrorCode(progress.error, 'learner_not_found')) {
    return (
      <NotFoundState
        headingLevel={2}
        title={copy.notFound.title}
        description={copy.notFound.description}
        backHref={backHref}
        backLabel={copy.back}
      />
    );
  }
  if (progress.error) {
    return (
      <ErrorState error={progress.error} headingLevel={2} onRetry={() => void progress.refetch()} />
    );
  }

  const {
    learner,
    summary,
    learning_paths: learningPaths,
    other_courses: otherCourses,
  } = progress.data;
  const reportHref = (courseId: string) => paths.admin.groupCourseReport(group.id, courseId);
  const sections = [
    ...learningPaths.map(path => ({key: path.id, title: path.title, courses: path.courses})),
    ...(otherCourses.length
      ? [{key: 'other', title: copy.otherCourses, courses: otherCourses}]
      : []),
  ];
  const completedOf = (courses: LearnerCourse[]) =>
    copy.pathMeta(courses.filter(c => c.status === 'completed').length, courses.length);

  return (
    <VStack as="section" gap={8} aria-labelledby={headingId}>
      <VStack gap={4}>
        <HStack>
          <BackLink href={backHref} label={copy.back} />
        </HStack>
        <VStack gap={2}>
          <Text type="supporting" color="secondary">
            {copy.eyebrow}
          </Text>
          <SectionHeader
            id={headingId}
            title={learner.full_name}
            description={learnerContact(learner)}
          />
          <HStack gap={3} vAlign="center" wrap="wrap">
            <LearnerStatusBadge status={learner.status} />
            <Text type="supporting" color="secondary">
              {meta(
                copy.joinedAt(formatDate(learner.joined_at)),
                learner.last_login
                  ? copy.lastLogin(formatDateTime(learner.last_login))
                  : copy.neverLoggedIn,
              )}
            </Text>
          </HStack>
        </VStack>
        <StatGrid stats={learnerStats(progress.data)} max={4} />
      </VStack>

      {summary.total === 0 ? (
        <StateMessage
          icon={BookOpen}
          headingLevel={3}
          title={copy.empty.title}
          description={copy.empty.description}
        />
      ) : (
        sections.map(section => (
          <VStack
            key={section.key}
            as="section"
            gap={4}
            aria-labelledby={`${sectionId}-${section.key}`}
          >
            <SectionHeader
              id={`${sectionId}-${section.key}`}
              level={3}
              title={section.title}
              meta={completedOf(section.courses)}
            />
            <LearnerCoursesTable courses={section.courses} reportHref={reportHref} />
          </VStack>
        ))
      )}
    </VStack>
  );
}
