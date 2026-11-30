import {useEffect, useRef, useState} from 'react';
import {useResetOnOpen} from '@/shared/hooks/useResetOnOpen';
import {useUploadContent} from '../api/queries';
import {fileProblem} from '../config/lessonKinds';
import type {UploadKind} from '../model/types';

/**
 * A file picked in a dialog and its upload straight to storage: checks the file against the
 * kind, reports progress, and cancels the upload when the dialog closes. A file picked for
 * another kind does not carry over.
 */
export function useContentUpload(kind: UploadKind | null, isOpen: boolean) {
  const uploadContent = useUploadContent();
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const clear = () => {
    setFile(null);
    setError(null);
  };
  useResetOnOpen(isOpen, () => {
    clear();
    setProgress(null);
  });
  const [fileKind, setFileKind] = useState(kind);
  if (fileKind !== kind) {
    setFileKind(kind);
    clear();
  }
  useEffect(() => {
    if (!isOpen) abortRef.current?.abort();
  }, [isOpen]);

  const choose = (files: File | File[] | null) => {
    const chosen = Array.isArray(files) ? (files[0] ?? null) : files;
    setFile(chosen);
    setError(chosen && kind ? fileProblem(kind, chosen) : null);
  };

  /** The new upload's id; undefined without a file; null when cancelled by closing. */
  const upload = async (): Promise<string | null | undefined> => {
    if (!file || !kind) return undefined;
    const controller = new AbortController();
    abortRef.current = controller;
    setProgress(0);
    try {
      return await uploadContent.mutateAsync({
        kind,
        file,
        onProgress: setProgress,
        signal: controller.signal,
      });
    } catch (uploadError) {
      if (controller.signal.aborted) return null;
      throw uploadError;
    } finally {
      abortRef.current = null;
      setProgress(null);
    }
  };

  return {
    file,
    error,
    setError,
    choose,
    upload,
    /** 0–100 while uploading, else null. */
    percent: progress === null ? null : Math.round(progress * 100),
  };
}

export type ContentUpload = ReturnType<typeof useContentUpload>;
