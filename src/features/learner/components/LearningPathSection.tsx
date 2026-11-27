import {useId} from 'react';
import {Button} from '@astryxdesign/core/Button';
import {VStack} from '@astryxdesign/core/VStack';
import {ArrowRight} from 'lucide-react';
import {content} from '@/content/vi';
import {AppIcon, SectionHeader} from '@/shared/components';
import {pathProgress} from '../model/progress';
import type {CourseSummary, LearningPath} from '../model/types';
import {CourseGrid} from './CourseGrid';

export interface LearningPathSectionProps {
  path: LearningPath;
  pathHref: string;
  courseHref: (course: CourseSummary) => string;
}

/** A learning path on the dashboard: title, progress, link to the path, its courses. */
export function LearningPathSection({path, pathHref, courseHref}: LearningPathSectionProps) {
  const headingId = useId();
  const {completed, total} = pathProgress(path);
  const copy = content.learner.path;

  return (
    <VStack as="section" gap={4} aria-labelledby={headingId}>
      <SectionHeader
        id={headingId}
        title={path.title}
        description={path.description}
        meta={copy.progress(completed, total)}
        action={
          <Button
            variant="ghost"
            href={pathHref}
            label={copy.open}
            endContent={<AppIcon icon={ArrowRight} />}
          />
        }
      />
      <CourseGrid courses={path.courses} hrefFor={courseHref} />
    </VStack>
  );
}
