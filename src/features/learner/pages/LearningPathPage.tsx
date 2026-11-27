import {Breadcrumbs, BreadcrumbItem} from '@astryxdesign/core/Breadcrumbs';
import {useParams} from 'react-router';
import {paths} from '@/app/router/paths';
import {usePageTitle} from '@/app/router/pageTitle';
import {content} from '@/content/vi';
import {CoverHero, ErrorState, LoadingState, NotFoundState, PageFrame} from '@/shared/components';
import {useLearningPaths} from '../api/queries';
import {HeroStats} from '../components/HeroStats';
import {PathCourseSteps} from '../components/PathCourseSteps';
import {pathProgress} from '../model/progress';

/** A learning path: cover, progress and its assigned courses in order. */
export default function LearningPathPage() {
  const {pathId = ''} = useParams();
  const copy = content.learner;
  const {data, isPending, error, refetch} = useLearningPaths();
  const path = data?.results.find(candidate => candidate.id === pathId);
  usePageTitle(path?.title);

  if (isPending) return <LoadingState />;
  if (error) {
    return (
      <PageFrame width="wide">
        <ErrorState error={error} headingLevel={1} onRetry={() => void refetch()} />
      </PageFrame>
    );
  }
  if (!path) {
    return (
      <NotFoundState
        title={copy.path.notFound.title}
        description={copy.path.notFound.description}
        backHref={paths.home}
      />
    );
  }

  const progress = pathProgress(path);

  return (
    <PageFrame width="wide" gap={8}>
      <Breadcrumbs label={copy.course.breadcrumbLabel}>
        <BreadcrumbItem href={paths.home}>{copy.nav.dashboard}</BreadcrumbItem>
        <BreadcrumbItem isCurrent>{path.title}</BreadcrumbItem>
      </Breadcrumbs>
      <CoverHero coverUrl={path.cover_url} title={path.title} description={path.description}>
        <HeroStats
          items={[
            copy.path.progress(progress.completed, progress.total),
            copy.dashboard.stats.progress(progress.percent),
          ]}
        />
      </CoverHero>
      <PathCourseSteps courses={path.courses} courseHref={course => paths.course(course.id)} />
    </PageFrame>
  );
}
