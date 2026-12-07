import {useEffect, useMemo, useState, type FormEvent} from 'react';
import {Avatar} from '@astryxdesign/core/Avatar';
import {FileInput} from '@astryxdesign/core/FileInput';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {content} from '@/content/vi';
import {FormDialog} from '@/shared/components/data';
import {FormErrorBanner} from '@/shared/components/form';
import {useNotify} from '@/shared/hooks/useNotify';
import {useResetOnOpen} from '@/shared/hooks/useResetOnOpen';
import {getErrorMessage} from '@/shared/utils/errorMessage';
import {useUploadAvatar} from '../api/queries';
import {AVATAR_RULES, type AvatarProblem} from '../model/avatarImage';
import {prepareAvatar} from '../model/prepareAvatar';

const copy = content.profile.avatar;

type Draft =
  | {state: 'empty'}
  | {state: 'preparing'; file: File}
  | {state: 'ready'; file: File; blob: Blob}
  | {state: 'invalid'; file: File; problem: AvatarProblem};

export interface AvatarDialogProps {
  fullName: string;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

/**
 * Pick a new avatar: the file is checked and re-drawn in the browser (prepareAvatar) as soon as
 * it is picked, the result is previewed, and only that square image is uploaded.
 */
export function AvatarDialog({fullName, isOpen, onOpenChange}: AvatarDialogProps) {
  const notify = useNotify();
  const upload = useUploadAvatar();
  const [draft, setDraft] = useState<Draft>({state: 'empty'});
  const [isMissing, setIsMissing] = useState(false);
  const [failure, setFailure] = useState<unknown>(null);
  const previewUrl = useBlobUrl(draft.state === 'ready' ? draft.blob : null);

  useResetOnOpen(isOpen, () => {
    setDraft({state: 'empty'});
    setIsMissing(false);
    setFailure(null);
  });

  const choose = async (file: File | null) => {
    setIsMissing(false);
    setFailure(null);
    if (!file) {
      setDraft({state: 'empty'});
      return;
    }
    setDraft({state: 'preparing', file});
    const prepared = await prepareAvatar(file);
    // A later pick replaces this one: keep only the latest result.
    setDraft(current =>
      current.state === 'preparing' && current.file === file
        ? 'blob' in prepared
          ? {state: 'ready', file, blob: prepared.blob}
          : {state: 'invalid', file, problem: prepared.problem}
        : current,
    );
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (draft.state !== 'ready') {
      setIsMissing(draft.state === 'empty');
      return;
    }
    setFailure(null);
    try {
      await upload.mutateAsync(draft.blob);
      notify.success(copy.saved);
      onOpenChange(false);
    } catch (error) {
      setFailure(error);
    }
  };

  const status =
    draft.state === 'invalid'
      ? {type: 'error' as const, message: copy.problems[draft.problem]}
      : isMissing
        ? {type: 'error' as const, message: copy.fileRequired}
        : undefined;

  return (
    <FormDialog
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      title={copy.title}
      subtitle={copy.subtitle}
      submitLabel={copy.submit}
      onSubmit={submit}
      isSubmitting={upload.isPending}
      width={480}
    >
      <FormErrorBanner message={failure ? getErrorMessage(failure) : null} />
      <FileInput
        label={copy.file}
        description={copy.hint}
        mode="dropzone"
        accept={AVATAR_RULES.accept.join(',')}
        value={draft.state === 'empty' ? null : draft.file}
        onChange={files => void choose(Array.isArray(files) ? (files[0] ?? null) : files)}
        isLoading={draft.state === 'preparing'}
        status={status}
      />
      {draft.state === 'preparing' && (
        <Text type="supporting" color="secondary" role="status">
          {copy.preparing}
        </Text>
      )}
      {previewUrl && (
        <VStack gap={2} hAlign="center">
          <Text type="label">{copy.preview}</Text>
          <Avatar name={fullName} src={previewUrl} size="xl" tooltip={false} />
        </VStack>
      )}
    </FormDialog>
  );
}

/** An object URL for a blob, revoked when the blob changes or the component goes. */
function useBlobUrl(blob: Blob | null): string | null {
  const url = useMemo(() => (blob ? URL.createObjectURL(blob) : null), [blob]);
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url);
    },
    [url],
  );
  return url;
}
