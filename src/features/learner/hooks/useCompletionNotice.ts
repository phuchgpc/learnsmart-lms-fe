import {useEffect, useEffectEvent, useRef} from 'react';
import {useNotify} from '@/shared/hooks/useNotify';
import type {LearningStatus} from '@/shared/model/learningStatus';

/**
 * Toast once when something on screen (a lesson, a course — `id`) turns completed while the
 * learner is here; nothing for items already completed when they arrive. `onCompleted` runs at
 * the same moment (the page celebrates with it).
 */
export function useCompletionNotice(
  id: string,
  status: LearningStatus | undefined,
  message: string,
  onCompleted?: () => void,
) {
  const notify = useNotify();
  const completed = useEffectEvent(() => onCompleted?.());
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
      completed();
    }
  }, [id, status, message, notify]);
}
