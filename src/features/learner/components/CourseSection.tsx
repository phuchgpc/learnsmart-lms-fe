import {useId} from 'react';
import {VStack} from '@astryxdesign/core/VStack';
import {SectionHeader} from '@/shared/components';
import type {CourseSummary} from '../model/types';
import {CourseGrid} from './CourseGrid';

export interface CourseSectionProps {
  title: string;
  /** A small line above the title naming the kind of section ("Chủ đề"). */
  overline?: string;
  courses: readonly CourseSummary[];
  hrefFor: (course: CourseSummary) => string;
}

/** A titled section of course cards on the dashboard (a topic, or the other courses). */
export function CourseSection({title, overline, courses, hrefFor}: CourseSectionProps) {
  const headingId = useId();
  return (
    <VStack as="section" gap={4} aria-labelledby={headingId}>
      <SectionHeader id={headingId} title={title} overline={overline} />
      <CourseGrid courses={courses} hrefFor={hrefFor} />
    </VStack>
  );
}
