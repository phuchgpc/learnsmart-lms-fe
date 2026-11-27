import {Grid} from '@astryxdesign/core/Grid';
import type {CourseSummary} from '../model/types';
import {CourseCard} from './CourseCard';

export interface CourseGridProps {
  courses: readonly CourseSummary[];
  hrefFor: (course: CourseSummary) => string;
  headingLevel?: 2 | 3 | 4;
}

/** Responsive grid of course cards (1 column on phones, up to 3 on desktop). */
export function CourseGrid({courses, hrefFor, headingLevel}: CourseGridProps) {
  return (
    <Grid columns={{minWidth: 260, max: 3, repeat: 'fill'}} gap={4} align="stretch">
      {courses.map(course => (
        <CourseCard
          key={course.id}
          course={course}
          href={hrefFor(course)}
          headingLevel={headingLevel}
        />
      ))}
    </Grid>
  );
}
