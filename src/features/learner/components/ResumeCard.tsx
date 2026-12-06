import {Badge} from '@astryxdesign/core/Badge';
import {Center} from '@astryxdesign/core/Center';
import {Heading} from '@astryxdesign/core/Heading';
import {HStack} from '@astryxdesign/core/HStack';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {BookOpen, Play} from 'lucide-react';
import {content} from '@/content/vi';
import {cn} from '@/lib/cn';
import {formatPercent} from '@/lib/format/number';
import {AppIcon, CountUp, DiscoverButton, ProgressRing} from '@/shared/components';
import type {CourseSummary} from '../model/types';
import {CourseFlagBadges} from './CourseFlagBadges';

export interface ResumeCardProps {
  course: CourseSummary;
  href: string;
  className?: string;
}

/**
 * The course to pick up next — the big card of the dashboard's bento. The cover fills the card
 * under a black gradient (100% at the foot, 0% higher up) with the title top-left; the course's
 * own progress (a white ring over a fainter white track) sits bottom-left and the one call to
 * action bottom-right, a DiscoverButton whose dark arrow disc fills the pill on hover.
 */
export function ResumeCard({course, href, className}: ResumeCardProps) {
  const isStarted = course.status === 'in_progress';
  const copy = content.learner;
  const resume = copy.dashboard.resume;
  const percent = isStarted ? course.percent : 0;

  return (
    <VStack
      as="article"
      aria-label={course.title}
      className={cn(
        'relative isolate min-h-96 overflow-hidden rounded-3xl bg-black text-white',
        className,
      )}
    >
      {course.thumbnail_url ? (
        <img
          src={course.thumbnail_url}
          alt=""
          loading="lazy"
          className="absolute inset-0 -z-20 size-full object-cover"
        />
      ) : (
        <Center className="absolute inset-0 -z-20 bg-brand-subtle text-brand-strong">
          <AppIcon icon={BookOpen} size="lg" />
        </Center>
      )}
      <VStack
        aria-hidden
        className="absolute inset-0 -z-10 bg-linear-to-t from-black/85 via-black/45 via-60% to-black/45"
      />

      <VStack gap={2} padding={10} vAlign="between" height="100%" className="min-h-96">
        <VStack gap={0} vAlign="between" className="h-full w-full">
          <HStack gap={2} vAlign="center" hAlign="between" wrap="wrap">
            <HStack gap={2} vAlign="center" wrap="wrap">
              <Badge
                variant="brand"
                icon={<AppIcon icon={Play} size="xsm" />}
                className="px-3 font-bold"
                label={isStarted ? resume.eyebrow : resume.startEyebrow}
              />
              <CourseFlagBadges course={course} />
            </HStack>
            {/* {course.estimated_minutes != null && (
              <CourseDurationBadge minutes={course.estimated_minutes} />
            )} */}
          </HStack>
          <VStack gap={0}>
            <Heading
              level={2}
              type="display-2"
              weight="bold"
              textWrap="balance"
              className="max-w-xl py-2 text-white"
            >
              {course.title}
            </Heading>
            <Text color="inherit" maxLines={2} className="max-w-md text-lg text-white/85">
              {course.description}
            </Text>
          </VStack>
        </VStack>

        <HStack gap={4} vAlign="end" hAlign="between" wrap="wrap">
          <VStack gap={2}>
            {/* <Text type="supporting" color="inherit" className="text-white/85">
              {resume.progressLabel}
            </Text> */}
            <HStack gap={3} vAlign="center">
              <ProgressRing
                value={percent}
                size="lg"
                className="size-8"
                trackClassName="stroke-white/30"
                arcClassName="stroke-white"
              />
              <VStack gap={0}>
                <Text
                  type="display-3"
                  size="xl"
                  weight="bold"
                  color="inherit"
                  className="tabular-nums"
                >
                  <CountUp value={percent} format={formatPercent} />
                </Text>
                {/* <Text type="supporting" color="inherit" className="text-white/85">
                  {isStarted ? resume.progressUnit.started : resume.progressUnit.notStarted}
                </Text> */}
              </VStack>
            </HStack>
          </VStack>

          <DiscoverButton href={href} label={copy.course.actions[course.status]} />
        </HStack>
      </VStack>
    </VStack>
  );
}
