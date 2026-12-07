import {Center} from '@astryxdesign/core/Center';
import {AppIcon} from '@/shared/components';
import {LESSON_KINDS} from '../config/lessonKinds';
import type {LessonKind} from '../model/types';

/** Lesson kind glyph on a muted tile. Named for screen readers (the kind is not written out). */
export function LessonKindIcon({kind}: {kind: LessonKind}) {
  return (
    <Center className="size-9 shrink-0 rounded-md bg-muted text-primary">
      <AppIcon icon={LESSON_KINDS[kind].icon} size="sm" label={LESSON_KINDS[kind].label} />
    </Center>
  );
}
