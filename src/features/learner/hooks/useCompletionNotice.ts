import {useEffect, useRef} from 'react';
import {useNotify} from '@/shared/hooks/useNotify';
import type {LearningStatus} from '@/shared/model/learningStatus';

/** Toast once when the open lesson turns completed (not for lessons already completed). */
export function useCompletionNotice(
  lessonId: string,
  status: LearningStatus | undefined,
  message: string,
) {
  const notify = useNotify();
  const previous = useRef<{lessonId: string; status: LearningStatus | undefined} | null>(null);

  useEffect(() => {
    const before = previous.current;
    previous.current = {lessonId, status};
    if (
      before?.lessonId === lessonId &&
      before.status !== undefined &&
      before.status !== 'completed' &&
      status === 'completed'
    ) {
      notify.success(message, `lesson-completed-${lessonId}`);
    }
  }, [lessonId, status, message, notify]);
}
