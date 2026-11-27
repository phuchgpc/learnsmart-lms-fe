import {useId} from 'react';
import {VStack} from '@astryxdesign/core/VStack';
import {BookOpen} from 'lucide-react';
import {useSearchParams} from 'react-router';
import {paths} from '@/app/router/paths';
import {content} from '@/content/vi';
import {useAuth} from '@/features/auth';
import {CoverHero, ErrorState, PageFrame, SectionHeader, StateMessage} from '@/shared/components';
import {CourseGrid} from '../components/CourseGrid';
import {DashboardSkeleton} from '../components/DashboardSkeleton';
import {ALL_GROUPS, GroupFilter} from '../components/GroupFilter';
import {HeroStats} from '../components/HeroStats';
import {LearningPathSection} from '../components/LearningPathSection';
import {ResumeCard} from '../components/ResumeCard';
import {useLearnerDashboard} from '../hooks/useLearnerDashboard';
import {givenName} from '../model/progress';
import type {CourseSummary} from '../model/types';

const courseHref = (course: CourseSummary) => paths.course(course.id);

/** B2 — learning paths and assigned courses, with the course to resume first. */
export default function LearnerDashboardPage() {
  const copy = content.learner.dashboard;
  const {user} = useAuth();
  const otherCoursesId = useId();
  const [searchParams, setSearchParams] = useSearchParams();
  const groupParam = searchParams.get('group') ?? ALL_GROUPS;
  const groupId = groupParam === ALL_GROUPS ? undefined : groupParam;
  const {view, groups, selectedGroup, isPending, error, retry} = useLearnerDashboard(groupId);

  const selectGroup = (value: string) =>
    setSearchParams(value === ALL_GROUPS ? {} : {group: value}, {replace: true});

  if (isPending) return <DashboardSkeleton />;
  if (error || !view) {
    return (
      <PageFrame width="wide">
        <ErrorState error={error} headingLevel={1} onRetry={() => void retry()} />
      </PageFrame>
    );
  }

  const {paths: learningPaths, otherCourses, summary, resume} = view;

  return (
    <PageFrame width="wide" gap={10}>
      <VStack gap={4}>
        <CoverHero
          coverUrl={selectedGroup?.cover_url}
          eyebrow={selectedGroup?.name}
          title={copy.greeting(givenName(user?.fullName ?? ''))}
        >
          {summary.total > 0 && (
            <HeroStats
              items={[
                copy.stats.courses(summary.total),
                copy.stats.completed(summary.completed),
                copy.stats.progress(summary.percent),
              ]}
            />
          )}
        </CoverHero>
        {groups.length > 1 && (
          <GroupFilter groups={groups} value={groupId ?? ALL_GROUPS} onChange={selectGroup} />
        )}
      </VStack>

      {summary.total === 0 ? (
        <StateMessage
          icon={BookOpen}
          title={copy.empty.title}
          description={copy.empty.description}
        />
      ) : (
        <>
          {resume && <ResumeCard course={resume} href={courseHref(resume)} />}

          {learningPaths.map(path => (
            <LearningPathSection
              key={path.id}
              path={path}
              pathHref={paths.learningPath(path.id)}
              courseHref={courseHref}
            />
          ))}

          {otherCourses.length > 0 && (
            <VStack as="section" gap={4} aria-labelledby={otherCoursesId}>
              <SectionHeader id={otherCoursesId} title={copy.otherCourses} />
              <CourseGrid courses={otherCourses} hrefFor={courseHref} />
            </VStack>
          )}
        </>
      )}
    </PageFrame>
  );
}
