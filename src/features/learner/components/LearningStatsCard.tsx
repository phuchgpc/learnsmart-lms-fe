import {useState} from 'react';
import {Center} from '@astryxdesign/core/Center';
import {Heading} from '@astryxdesign/core/Heading';
import {HStack} from '@astryxdesign/core/HStack';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {Check, CircleCheck} from 'lucide-react';
import {content} from '@/content/vi';
import {cn} from '@/lib/cn';
import {formatPercent} from '@/lib/format/number';
import {AppIcon, CountUp, ProgressRing} from '@/shared/components';
import type {ProgressSummary} from '../model/progress';

/** Decorative artwork in `public/image/`, blended over the card's brand color with `overlay`. */
const BACKGROUND_SRC = '/image/progress-background.svg';

const pickRandom = <T,>(items: readonly T[]): T | undefined =>
  items[Math.floor(Math.random() * items.length)];

export interface LearningStatsCardProps {
  summary: ProgressSummary;
  className?: string;
}

/**
 * The overall-progress card of the dashboard's bento: courses completed out of those assigned,
 * and the average progress. A brand-colored card with artwork blended over it (`overlay`); a huge progress ring of the overall percentage,
 * faint, sits in the corner behind the text (with a check in its middle at 100%), and the
 * completed-courses badge is green. The line below is a random encouragement or study tip per
 * visit, or a congratulation once every course is done.
 */
export function LearningStatsCard({summary, className}: LearningStatsCardProps) {
  const copy = content.learner.dashboard;
  const completed = copy.stats.completedOf(summary.completed, summary.total);
  const isAllDone = summary.total > 0 && summary.percent >= 100;
  // A new encouragement or tip on each visit (kept while the page stays open).
  const [hint] = useState(() => pickRandom(copy.overview.hints));

  return (
    <VStack
      as="section"
      aria-label={copy.overview.title}
      gap={6}
      padding={8}
      vAlign="between"
      className={cn(
        'relative isolate min-h-96 overflow-hidden rounded-3xl bg-gradient-to-tr from-brand to-brand/90 text-on-brand',
        className,
      )}
    >
      <img
        src={BACKGROUND_SRC}
        alt=""
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-20 size-full object-cover opacity-50 mix-blend-multiply"
      />
      {/* The ring, with a check in its middle once everything is done (the line below says so). */}
      <Center
        aria-hidden
        className="pointer-events-none absolute top-3 right-3 -z-10 size-72 opacity-30"
      >
        <ProgressRing
          value={summary.percent}
          size="lg"
          className="absolute inset-0 size-full"
          trackClassName="stroke-on-brand/40"
          arcClassName="stroke-on-brand"
        />
        {isAllDone && <AppIcon icon={Check} className="size-32 text-on-brand" />}
      </Center>
      <HStack gap={6} vAlign="start" hAlign="between" wrap="wrap">
        <VStack gap={3} className="max-w-xs min-w-40 flex-1 basis-40">
          <Heading level={2} type="display-3" weight="bold" color="inherit">
            {copy.overview.title}
          </Heading>

          <VStack hAlign="start">
            <Text
              type="display-1"
              weight="bold"
              color="inherit"
              className="text-8xl leading-none text-on-brand tabular-nums opacity-100"
            >
              <CountUp value={summary.percent} format={formatPercent} />
            </Text>
            {/* <Text color="inherit" className="text-black/80">
            {copy.overview.overall}
          </Text> */}
          </VStack>
        </VStack>
      </HStack>
      <Text
        color="inherit"
        className="max-w-2xl font-serif text-xl text-on-brand/80 italic"
        textWrap="pretty"
      >
        {isAllDone ? copy.overview.allDone : hint}
      </Text>
      <HStack gap={4} vAlign="end" hAlign="start" wrap="wrap">
        <HStack
          gap={2}
          vAlign="center"
          className="text-success-strong w-fit rounded-full border bg-white/10 px-3.5 py-2"
        >
          <AppIcon icon={CircleCheck} size="sm" />
          <Text type="label" weight="bold" color="inherit">
            {`${completed.value} ${completed.label}`}
          </Text>
        </HStack>
      </HStack>
    </VStack>
  );
}
