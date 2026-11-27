import {Button} from '@astryxdesign/core/Button';
import {HStack} from '@astryxdesign/core/HStack';
import {ArrowLeft, ArrowRight} from 'lucide-react';
import {content} from '@/content/vi';
import {AppIcon} from '@/shared/components';

export interface LessonPagerProps {
  previousHref?: string;
  nextHref?: string;
  /** Where "next" goes after the last lesson. */
  courseHref: string;
}

/** Previous / next lesson. After the last lesson, the main button returns to the course. */
export function LessonPager({previousHref, nextHref, courseHref}: LessonPagerProps) {
  const copy = content.learner.lesson;
  return (
    <HStack
      as="nav"
      aria-label={copy.pagerLabel}
      gap={3}
      hAlign={previousHref ? 'between' : 'end'}
      wrap="wrap"
    >
      {previousHref && (
        <Button
          variant="secondary"
          href={previousHref}
          label={copy.previous}
          icon={<AppIcon icon={ArrowLeft} />}
        />
      )}
      <Button
        variant="primary"
        href={nextHref ?? courseHref}
        label={nextHref ? copy.next : copy.backToCourse}
        endContent={<AppIcon icon={ArrowRight} />}
      />
    </HStack>
  );
}
