import {useEffect, useRef, useState, type FormEvent} from 'react';
import {FileInput} from '@astryxdesign/core/FileInput';
import {content} from '@/content/vi';
import {ProgressMeter} from '@/shared/components';
import {FormDialog} from '@/shared/components/data';
import {FormErrorBanner} from '@/shared/components/form';
import {useNotify} from '@/shared/hooks/useNotify';
import {useResetOnOpen} from '@/shared/hooks/useResetOnOpen';
import {getErrorMessage} from '@/shared/utils/errorMessage';
import {useUploadLibraryFile} from '../api/queries';
import {ACCEPTED_EXTENSIONS, contentTypeFor} from '../config/fileTypes';
import {LIBRARY_UPLOAD_RULES} from '../model/types';

export interface UploadFileDialogProps {
  groupId: string;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

/** Pick a file, upload it straight to storage with progress; closing cancels the upload. */
export function UploadFileDialog({groupId, isOpen, onOpenChange}: UploadFileDialogProps) {
  const copy = content.admin.library.upload;
  const notify = useNotify();
  const upload = useUploadLibraryFile(groupId);
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [failure, setFailure] = useState<unknown>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useResetOnOpen(isOpen, () => {
    setFile(null);
    setFileError(null);
    setFailure(null);
    setProgress(null);
  });
  // Closing the dialog cancels an upload in flight.
  useEffect(() => {
    if (!isOpen) abortRef.current?.abort();
  }, [isOpen]);

  const choose = (files: File | File[] | null) => {
    const chosen = Array.isArray(files) ? (files[0] ?? null) : files;
    setFile(chosen);
    setFailure(null);
    setFileError(
      chosen && !contentTypeFor(chosen.name)
        ? copy.typeNotAllowed
        : chosen && chosen.size > LIBRARY_UPLOAD_RULES.maxBytes
          ? copy.tooLarge
          : null,
    );
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!file) {
      setFileError(copy.fileRequired);
      return;
    }
    const contentType = contentTypeFor(file.name);
    if (!contentType || fileError) return;

    const controller = new AbortController();
    abortRef.current = controller;
    setFailure(null);
    setProgress(0);
    try {
      await upload.mutateAsync({
        file,
        contentType,
        onProgress: setProgress,
        signal: controller.signal,
      });
      notify.success(copy.success(file.name));
      onOpenChange(false);
    } catch (error) {
      if (!controller.signal.aborted) setFailure(error);
      setProgress(null);
    } finally {
      abortRef.current = null;
    }
  };

  const percent = progress === null ? null : Math.round(progress * 100);

  return (
    <FormDialog
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      title={copy.title}
      subtitle={copy.subtitle}
      submitLabel={copy.submit}
      onSubmit={submit}
      isSubmitting={upload.isPending}
      width={520}
    >
      <FormErrorBanner message={failure ? getErrorMessage(failure) : null} />
      <FileInput
        label={copy.file}
        mode="dropzone"
        accept={ACCEPTED_EXTENSIONS}
        value={file}
        onChange={choose}
        isDisabled={upload.isPending}
        status={fileError ? {type: 'error', message: fileError} : undefined}
      />
      {percent !== null && (
        <ProgressMeter
          label={copy.progressLabel}
          value={percent}
          formatValue={value => copy.uploading(value)}
        />
      )}
    </FormDialog>
  );
}
