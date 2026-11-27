import {Center} from '@astryxdesign/core/Center';
import {ClickableCard} from '@astryxdesign/core/ClickableCard';
import {Grid} from '@astryxdesign/core/Grid';
import {Heading} from '@astryxdesign/core/Heading';
import {HStack} from '@astryxdesign/core/HStack';
import {StackItem} from '@astryxdesign/core/Stack';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {BookOpen, Check} from 'lucide-react';
import {content} from '@/content/vi';
import {cn} from '@/lib/cn';
import {AppIcon, CoverImage, ProgressMeter, StatusBadge} from '@/shared/components';
import type {LearningStatus} from '@/shared/model/learningStatus';
import type {CourseSummary} from '../model/types';

const MARKER_STYLES: Record<LearningStatus, string> = {
  completed: 'bg-ls-orange text-black',
  in_progress: 'border-2 border-ls-orange bg-surface text-primary',
  not_started: 'bg-muted text-secondary',
};

function StepMarker({index, status}: {index: number; status: LearningStatus}) {
  return (
    <Center
      aria-hidden
      className={cn('size-10 shrink-0 rounded-full font-bold', MARKER_STYLES[status])}
    >
      {status === 'completed' ? <AppIcon icon={Check} size="sm" /> : index}
    </Center>
  );
}

export interface PathCourseStepsProps {
  courses: readonly CourseSummary[];
  courseHref: (course: CourseSummary) => string;
}

/** The path's courses in order, as a numbered vertical journey. */
export function PathCourseSteps({courses, courseHref}: PathCourseStepsProps) {
  const copy = content.learner;
  return (
    <VStack as="ol" gap={0}>
      {courses.map((course, index) => {
        const isLast = index === courses.length - 1;
        return (
          <HStack as="li" key={course.id} gap={4} vAlign="stretch">
            <VStack hAlign="center" gap={0}>
              <StepMarker index={index + 1} status={course.status} />
              {!isLast && <StackItem size="fill" className="my-1 w-0.5 bg-border" />}
            </VStack>
            <StackItem size="fill" className={cn(!isLast && 'pb-6')}>
              <ClickableCard
                href={courseHref(course)}
                label={course.title}
                padding={0}
                className="overflow-hidden"
              >
                <Grid columns={{minWidth: 220, max: 2, repeat: 'fit'}} gap={0} align="stretch">
                  <CoverImage
                    src={course.thumbnail_url}
                    fallbackIcon={BookOpen}
                    isRounded={false}
                  />
                  <VStack gap={3} padding={5} vAlign="center">
                    <HStack gap={2} vAlign="center" wrap="wrap">
                      <Text type="supporting" weight="bold" color="secondary">
                        {copy.path.step(index + 1)}
                      </Text>
                      <StatusBadge status={course.status} />
                    </HStack>
                    <VStack gap={1}>
                      <Heading level={2} weight="bold" maxLines={2}>
                        {course.title}
                      </Heading>
                      <Text color="secondary" maxLines={2}>
                        {course.description}
                      </Text>
                    </VStack>
                    <ProgressMeter
                      label={copy.course.progressLabel(course.title)}
                      value={course.percent}
                    />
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
