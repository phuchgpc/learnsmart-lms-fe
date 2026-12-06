import {ClickableCard} from '@astryxdesign/core/ClickableCard';
import {Heading} from '@astryxdesign/core/Heading';
import {HStack} from '@astryxdesign/core/HStack';
import {StackItem} from '@astryxdesign/core/Stack';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {BookOpen} from 'lucide-react';
import {CoverImage} from '@/shared/components';
import type {CourseSummary} from '../model/types';
import {CourseStatusBadges} from './CourseStatusBadges';

export interface CourseCardProps {
  course: CourseSummary;
  href: string;
  headingLevel?: 2 | 3 | 4;
}

/** Course tile: cover, status (+ progress ring), title, short description. The whole card is the link. */
export function CourseCard({course, href }: CourseCardProps) {
  return (
    <VStack className="group relative isolate h-full">
      {/* A soft orange background that blooms behind the card as it grows. */}
      <VStack
        aria-hidden
        className="absolute inset-0 -z-10 rounded-xl bg-[#c2c2c2]/90 opacity-0 blur-xl transition-all duration-300 ease-in-out group-hover:scale-110 group-hover:opacity-100 motion-reduce:transition-none"
      />
      <ClickableCard
        href={href}
        label={course.title}
        padding={0}
        height="100%"
        className="overflow-hidden transition-all duration-300 ease-in-out hover:scale-105 hover:after:bg-transparent active:scale-100 motion-reduce:transition-none motion-reduce:hover:scale-100"
      >
        <VStack height="100%">
          <CoverImage src={course.thumbnail_url} fallbackIcon={BookOpen} isRounded={false} />
          <StackItem size="fill" className="flex flex-col gap-3 p-6">
            <HStack gap={2} vAlign="center" wrap="wrap">
              <CourseStatusBadges course={course} />
            </HStack>
            <VStack gap={1}>
              <Heading level={2} weight="bold" maxLines={2} className="py-2">
                {course.title}
              </Heading>
              <Text color="secondary" maxLines={2}>
                {course.description}
              </Text>
            </VStack>
          </StackItem>
        </VStack>
      </ClickableCard>
    </VStack>
  );
}
