import {ClickableCard} from '@astryxdesign/core/ClickableCard';
import {Heading} from '@astryxdesign/core/Heading';
import {StackItem} from '@astryxdesign/core/Stack';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {BookOpen} from 'lucide-react';
import {content} from '@/content/vi';
import {CoverImage, ProgressMeter, StatusBadge} from '@/shared/components';
import type {CourseSummary} from '../model/types';

export interface CourseCardProps {
  course: CourseSummary;
  href: string;
  headingLevel?: 2 | 3 | 4;
}

/** Course tile: cover, status, title, short description, progress. The whole card is the link. */
export function CourseCard({course, href, headingLevel = 3}: CourseCardProps) {
  return (
    <ClickableCard
      href={href}
      label={course.title}
      padding={0}
      height="100%"
      className="overflow-hidden"
    >
      <VStack height="100%">
        <CoverImage src={course.thumbnail_url} fallbackIcon={BookOpen} isRounded={false} />
        <StackItem size="fill" className="flex flex-col gap-3 p-4">
          <StatusBadge status={course.status} />
          <VStack gap={1}>
            <Heading level={headingLevel} weight="bold" maxLines={2}>
              {course.title}
            </Heading>
            <Text color="secondary" maxLines={2}>
              {course.description}
            </Text>
          </VStack>
          <StackItem size="fill" />
          <ProgressMeter
            label={content.learner.course.progressLabel(course.title)}
            value={course.percent}
          />
        </StackItem>
      </VStack>
    </ClickableCard>
  );
}
