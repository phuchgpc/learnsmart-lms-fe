import {useCallback, useMemo} from 'react';
import {useToast} from '@astryxdesign/core/Toast';
import {getErrorMessage} from '@/shared/utils/errorMessage';

/** Toasts for the result of a one-click action (no form to show errors in). */
export function useNotify() {
  const showToast = useToast();

  const success = useCallback(
    (body: string, uniqueID?: string) => showToast({body, uniqueID}),
    [showToast],
  );

  const error = useCallback(
    (cause: unknown) => showToast({type: 'error', body: getErrorMessage(cause)}),
    [showToast],
  );

  return useMemo(() => ({success, error}), [success, error]);
}
