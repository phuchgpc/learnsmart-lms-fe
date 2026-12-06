import {Button} from '@astryxdesign/core/Button';
import {VStack} from '@astryxdesign/core/VStack';
import {ArrowRight} from 'lucide-react';
import {content} from '@/content/vi';
import {AppIcon} from '@/shared/components';

export interface LessonPagerProps {
  /** The next lesson; absent after the last one. */
  nextHref?: string;
  /** Where "next" goes after the last lesson. */
  courseHref: string;
}

/**
 * The main button under a finished lesson: on to the next one, or — after the last lesson —
 * back to the course. It fills its footer edge to edge (no padding, square corners).
 */
export function LessonPager({nextHref, courseHref}: LessonPagerProps) {
  const copy = content.learner.lesson;
  return (
    <VStack as="nav" aria-label={copy.pagerLabel} width="100%">
      <Button
        variant="primary"
        width="100%"
        className="h-14 rounded-none text-xl font-bold"
        href={nextHref ?? courseHref}
        label={nextHref ? copy.next : copy.backToCourse}
        endContent={<AppIcon icon={ArrowRight} />}
      />
    </VStack>
  );
}
