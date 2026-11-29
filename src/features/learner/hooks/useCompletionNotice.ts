import {useEffect, useRef} from 'react';
import {useNotify} from '@/shared/hooks/useNotify';
import type {LearningStatus} from '@/shared/model/learningStatus';

/**
 * Toast once when something on screen (a lesson, a course — `id`) turns completed while the
 * learner is here; nothing for items already completed when they arrive.
 */
export function useCompletionNotice(
  id: string,
  status: LearningStatus | undefined,
  message: string,
) {
  const notify = useNotify();
  const previous = useRef<{id: string; status: LearningStatus | undefined} | null>(null);

  useEffect(() => {
    const before = previous.current;
    previous.current = {id, status};
    if (
      before?.id === id &&
      before.status !== undefined &&
      before.status !== 'completed' &&
      status === 'completed'
    ) {
      notify.success(message, `completed-${id}`);
    }
  }, [id, status, message, notify]);
}
