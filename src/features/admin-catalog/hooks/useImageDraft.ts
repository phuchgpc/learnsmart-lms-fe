import {useEffect, useMemo, useState} from 'react';
import {useResetOnOpen} from '@/shared/hooks/useResetOnOpen';

/**
 * An image being edited in a dialog: a new file to upload, or the saved one removed. Starts
 * over each time the dialog opens; the preview URL is freed when no longer shown.
 */
export function useImageDraft(isOpen: boolean, savedUrl: string | null) {
  const [file, setFile] = useState<File | null>(null);
  const [isRemoved, setIsRemoved] = useState(false);

  useResetOnOpen(isOpen, () => {
    setFile(null);
    setIsRemoved(false);
  });

  const previewUrl = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(
    () => () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    },
    [previewUrl],
  );

  return {
    file,
    shownUrl: previewUrl ?? (isRemoved ? null : savedUrl),
    /** What saving should do with the image. */
    change: file ? ('upload' as const) : isRemoved && savedUrl ? ('remove' as const) : null,
    choose: (next: File | null) => {
      setFile(next);
      setIsRemoved(false);
    },
    remove: () => {
      setFile(null);
      setIsRemoved(true);
    },
  };
}

export type ImageDraft = ReturnType<typeof useImageDraft>;
