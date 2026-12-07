import {Center} from '@astryxdesign/core/Center';
import {ClickableCard} from '@astryxdesign/core/ClickableCard';
import {Grid} from '@astryxdesign/core/Grid';
import {Heading} from '@astryxdesign/core/Heading';
import {HStack} from '@astryxdesign/core/HStack';
import {StackItem} from '@astryxdesign/core/Stack';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {BookOpen, Check} from 'lucide-react';
import {cn} from '@/lib/cn';
import {formatPercent} from '@/lib/format/number';
import {AppIcon, CoverImage, ProgressRing} from '@/shared/components';
import type {CourseSummary} from '../model/types';
import {CourseStatusBadges} from './CourseStatusBadges';

/**
 * A course's marker on the path's rail. Not started: an empty gray ring. In progress: the brand-colored
 * progress ring with the percentage inside. Completed: a solid green disc with a white check.
 * Decorative — the card beside it says the status in words.
 */
function StepMarker({course}: {course: CourseSummary}) {
  if (course.status === 'completed') {
    return (
      <Center aria-hidden className="size-12 shrink-0 rounded-full bg-success text-on-success">
        <AppIcon icon={Check} size="md" />
      </Center>
    );
  }
  const isStarted = course.status === 'in_progress';
  return (
    <Center aria-hidden className="relative size-12 shrink-0">
      <ProgressRing
        value={isStarted ? course.percent : 0}
        size="lg"
        className="absolute inset-0 size-12"
      />
      {isStarted && (
        <Text type="supporting" size="sm" weight="bold" color="primary">
          {formatPercent(course.percent)}
        </Text>
      )}
    </Center>
  );
}

export interface PathCourseStepsProps {
  courses: readonly CourseSummary[];
  courseHref: (course: CourseSummary) => string;
}

/** The path's courses in order, as a vertical journey. */
export function PathCourseSteps({courses, courseHref}: PathCourseStepsProps) {
  return (
    <VStack as="ol" gap={0}>
      {courses.map((course, index) => {
        const isLast = index === courses.length - 1;
        return (
          <HStack as="li" key={course.id} gap={4} vAlign="stretch">
            <VStack hAlign="center" gap={0}>
              <StepMarker course={course} />
              {!isLast && <StackItem size="fill" className="my-1 w-0.5 bg-border" />}
            </VStack>
            <StackItem size="fill" className={cn(!isLast && 'pb-6')}>
              <ClickableCard
                href={courseHref(course)}
                label={course.title}
                padding={0}
                className="overflow-hidden transition-all duration-300 ease-in-out hover:scale-101 hover:shadow-xl focus-visible:shadow-md"
              >
                <Grid columns={{minWidth: 220, max: 2, repeat: 'fit'}} gap={0} align="stretch">
                  <CoverImage
                    src={course.thumbnail_url}
                    fallbackIcon={BookOpen}
                    isRounded={false}
                  />
                  <VStack gap={3} padding={5} vAlign="center">
                    <HStack gap={2} vAlign="center" wrap="wrap">
                      <CourseStatusBadges course={course} />
                    </HStack>
                    <VStack gap={1}>
                      <Heading level={1} weight="bold" maxLines={2}>
                        {course.title}
                      </Heading>
                      <Text color="secondary" maxLines={2}>
                        {course.description}
                      </Text>
                    </VStack>
                  </VStack>
                </Grid>
              </ClickableCard>
            </StackItem>
          </HStack>
        );
      })}
    </VStack>
  );
}
