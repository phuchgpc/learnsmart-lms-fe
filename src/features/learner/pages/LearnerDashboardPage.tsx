import {useEffect} from 'react';
import {VStack} from '@astryxdesign/core/VStack';
import {BookOpen} from 'lucide-react';
import {useSearchParams} from 'react-router';
import {paths} from '@/app/router/paths';
import {content} from '@/content/vi';
import {useActiveGroup} from '@/features/accent';
import {useAuth} from '@/features/auth';
import {CoverHero, ErrorState, PageFrame, StateMessage} from '@/shared/components';
import {groupCoverOrDefault} from '@/shared/config/groupCovers';
import {CourseSection} from '../components/CourseSection';
import {DashboardSkeleton} from '../components/DashboardSkeleton';
import {ALL_GROUPS, GroupFilter} from '../components/GroupFilter';
import {LearningPathSection} from '../components/LearningPathSection';
import {ResumeBento} from '../components/ResumeBento';
import {useLearnerDashboard} from '../hooks/useLearnerDashboard';
import {givenName} from '../model/progress';
import type {CourseSummary} from '../model/types';

const courseHref = (course: CourseSummary) => paths.course(course.id);

/**
 * B2 — learning paths, then one section per topic (none when no topic has a course), then the
 * courses outside any path, with the course to resume first.
 */
export default function LearnerDashboardPage() {
  const copy = content.learner.dashboard;
  const {user} = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  // The group in view: the link's `?group=`, else the one remembered from last time. The
  // accent color follows the same remembered group (see useLearnerAccent).
  const [activeGroup, setActiveGroup] = useActiveGroup();
  const groupParam = searchParams.get('group');
  const groupId = groupParam ? (groupParam === ALL_GROUPS ? undefined : groupParam) : activeGroup;
  const {view, topics, groups, selectedGroup, isPending, error, retry} =
    useLearnerDashboard(groupId);

  useEffect(() => {
    if (groupParam) setActiveGroup(groupParam === ALL_GROUPS ? undefined : groupParam);
  }, [groupParam, setActiveGroup]);

  const selectGroup = (value: string) => {
    setActiveGroup(value === ALL_GROUPS ? undefined : value);
    setSearchParams(value === ALL_GROUPS ? {} : {group: value}, {replace: true});
  };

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
          coverUrl={groupCoverOrDefault(selectedGroup?.cover_url)}
          eyebrow={selectedGroup?.name}
          title={copy.greeting(givenName(user?.fullName ?? ''))}
          isCentered
        />
        {groups.length > 1 && (
          <GroupFilter
            groups={groups}
            value={selectedGroup?.id ?? ALL_GROUPS}
            onChange={selectGroup}
          />
        )}

        {summary.total === 0 ? (
          <StateMessage
            icon={BookOpen}
            title={copy.empty.title}
            description={copy.empty.description}
          />
        ) : (
          <VStack gap={10}>
            <ResumeBento
              resume={resume}
              resumeHref={resume && courseHref(resume)}
              summary={summary}
            />

            {learningPaths.map(path => (
              <LearningPathSection
                key={path.id}
                path={path}
                pathHref={paths.learningPath(path.id)}
                courseHref={courseHref}
              />
            ))}

            {topics.map(topic => (
              <CourseSection
                key={topic.name}
                overline={copy.topicOverline}
                title={topic.name}
                courses={topic.courses}
                hrefFor={courseHref}
              />
            ))}

            {otherCourses.length > 0 && (
              <CourseSection
                title={copy.otherCourses}
                courses={otherCourses}
                hrefFor={courseHref}
              />
            )}
          </VStack>
        )}
      </VStack>
    </PageFrame>
  );
}
