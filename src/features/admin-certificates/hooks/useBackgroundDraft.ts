import {useEffect, useMemo, useRef, useState} from 'react';
import {content} from '@/content/vi';
import {dimensionProblem, fileProblem, orientationFor} from '../model/background';
import type {PageOrientation} from '../model/types';

const errors = content.certificates.editor.backgroundErrors;

async function imageSize(file: File): Promise<{width: number; height: number}> {
  const bitmap = await createImageBitmap(file);
  const size = {width: bitmap.width, height: bitmap.height};
  bitmap.close();
  return size;
}

/**
 * A new background picked in the template editor: checked in the browser (type, size, A4
 * proportions, resolution) before it is shown in the preview. The preview URL is freed when no
 * longer shown.
 */
export function useBackgroundDraft() {
  const [draft, setDraft] = useState<{file: File; orientation: PageOrientation} | null>(null);
  /** What the file picker shows: the last file picked, even one that was refused. */
  const [picked, setPicked] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** Only the latest pick may land (decoding is async). */
  const pick = useRef(0);

  const previewUrl = useMemo(() => (draft ? URL.createObjectURL(draft.file) : null), [draft]);
  useEffect(
    () => () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    },
    [previewUrl],
  );

  const choose = async (files: File | File[] | null) => {
    const file = Array.isArray(files) ? (files[0] ?? null) : files;
    const current = ++pick.current;
    setPicked(file);
    setError(null);
    if (!file) {
      setDraft(null);
      return;
    }
    const problem = fileProblem(file);
    if (problem) {
      setDraft(null);
      setError(errors[problem]);
      return;
    }
    try {
      const {width, height} = await imageSize(file);
      if (current !== pick.current) return;
      const sizeProblem = dimensionProblem(width, height);
      const orientation = orientationFor(width, height);
      if (sizeProblem || !orientation) {
        setDraft(null);
        setError(errors[sizeProblem ?? 'ratio']);
        return;
      }
      setDraft({file, orientation});
    } catch {
      if (current !== pick.current) return;
      setDraft(null);
      setError(errors.unreadable);
    }
  };

  return {
    /** The valid new background, to upload. */
    file: draft?.file ?? null,
    picked,
    orientation: draft?.orientation ?? null,
    previewUrl,
    error,
    setError,
    choose,
    clear: () => {
      pick.current++;
      setPicked(null);
      setDraft(null);
      setError(null);
    },
  };
}

export type BackgroundDraft = ReturnType<typeof useBackgroundDraft>;
