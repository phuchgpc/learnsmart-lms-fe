import {AspectRatio} from '@astryxdesign/core/AspectRatio';
import {Center} from '@astryxdesign/core/Center';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {content} from '@/content/vi';
import {AppIcon} from '@/shared/components';
import {LESSON_KINDS} from '../config/lessonKinds';
import type {LessonKind} from '../model/types';

/**
 * Stand-in for the lesson player (HLS video / SCORM iframe / survey — phase 2; the backend has
 * no lesson-content API yet).
 */
export function LessonViewerPlaceholder({kind}: {kind: LessonKind}) {
  return (
    <AspectRatio ratio={16 / 9}>
      <Center className="size-full rounded-xl bg-black p-6 text-white">
        <VStack gap={3} hAlign="center">
          <AppIcon icon={LESSON_KINDS[kind].icon} size="lg" className="text-ls-orange" />
          <Text color="inherit" justify="center" className="text-white/80">
            {content.learner.lesson.playerPending}
          </Text>
        </VStack>
      </Center>
    </AspectRatio>
  );
}
