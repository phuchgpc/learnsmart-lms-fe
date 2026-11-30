import {useEffect, useEffectEvent, useRef, useState} from 'react';
import {FileInput} from '@astryxdesign/core/FileInput';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {zodResolver} from '@hookform/resolvers/zod';
import {useForm, useWatch} from 'react-hook-form';
import {content} from '@/content/vi';
import {formatBytes} from '@/lib/format/number';
import {AppIcon, ProgressMeter} from '@/shared/components';
import {FormDialog} from '@/shared/components/data';
import {FormErrorBanner, FormRadioListField, FormTextField} from '@/shared/components/form';
import {useFormSubmit} from '@/shared/hooks/useFormSubmit';
import {useNotify} from '@/shared/hooks/useNotify';
import {useResetOnOpen} from '@/shared/hooks/useResetOnOpen';
import {useAddLesson, useUpdateLesson, useUploadContent} from '../api/queries';
import {ADMIN_LESSON_KINDS, acceptFor, fileProblem, uploadKindOf} from '../config/lessonKinds';
import {lessonIssue} from '../model/readiness';
import {lessonInfoSchema, type LessonInfoValues} from '../model/schemas';
import type {CatalogLesson, CatalogModule} from '../model/types';
import {LessonIssueBadge} from './LessonIssueBadge';

const FIELDS = ['title', 'kind'] as const;
const copy = content.catalog.lesson;

const KIND_OPTIONS = ADMIN_LESSON_KINDS.map(kind => ({
  value: kind.kind,
  label: kind.label,
  description: kind.description,
  startContent: <AppIcon icon={kind.icon} />,
}));

export type LessonDialogTarget =
  {mode: 'add'; module: CatalogModule} | {mode: 'edit'; lesson: CatalogLesson};

export interface LessonDialogProps {
  courseId: string;
  target: LessonDialogTarget | null;
  onClose: () => void;
  /** A new survey lesson: go write its questions. */
  onSurveyCreated: (lessonId: string) => void;
}

/**
 * Add a lesson (kind, title, its file) or edit one (title, replace the file). The file goes
 * straight to storage with progress; closing the dialog cancels the upload.
 */
export function LessonDialog({courseId, target, onClose, onSurveyCreated}: LessonDialogProps) {
  const notify = useNotify();
  const isOpen = target !== null;
  const editing = target?.mode === 'edit' ? target.lesson : null;
  const addLesson = useAddLesson(courseId);
  const updateLesson = useUpdateLesson(courseId);
  const uploadContent = useUploadContent();

  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const form = useForm<LessonInfoValues>({
    resolver: zodResolver(lessonInfoSchema),
    defaultValues: {kind: 'video', title: ''},
  });
  const kind = useWatch({control: form.control, name: 'kind'});
  const uploadKind = uploadKindOf(editing?.kind ?? kind);

  useResetOnOpen(isOpen, () => {
    setFile(null);
    setFileError(null);
    setProgress(null);
  });
  // A file picked for another kind of lesson does not carry over.
  const [fileKind, setFileKind] = useState(uploadKind);
  if (fileKind !== uploadKind) {
    setFileKind(uploadKind);
    setFile(null);
    setFileError(null);
  }
  const resetForm = useEffectEvent(() =>
    form.reset({kind: editing?.kind ?? 'video', title: editing?.title ?? ''}),
  );
  useEffect(() => {
    if (isOpen) resetForm();
    // Closing the dialog cancels an upload in flight.
    else abortRef.current?.abort();
  }, [isOpen]);

  const choose = (files: File | File[] | null) => {
    const chosen = Array.isArray(files) ? (files[0] ?? null) : files;
    setFile(chosen);
    setFileError(chosen && uploadKind ? fileProblem(uploadKind, chosen) : null);
  };

  /** The new upload's id; undefined without a file; null when cancelled by closing. */
  const upload = async (): Promise<string | null | undefined> => {
    if (!file || !uploadKind) return undefined;
    const controller = new AbortController();
    abortRef.current = controller;
    setProgress(0);
    try {
      return await uploadContent.mutateAsync({
        kind: uploadKind,
        file,
        onProgress: setProgress,
        signal: controller.signal,
      });
    } catch (error) {
      if (controller.signal.aborted) return null;
      throw error;
    } finally {
      abortRef.current = null;
      setProgress(null);
    }
  };

  const {submit, formError, isSubmitting} = useFormSubmit(
    form,
    async values => {
      if (uploadKind && !editing && !file) {
        setFileError(copy.validation.fileRequired[uploadKind]);
        return;
      }
      if (fileError) return;
      const uploadedId = await upload();
      if (uploadedId === null) return;
      const attached = uploadedId
        ? uploadKind === 'video'
          ? {video_id: uploadedId}
          : {scorm_package_id: uploadedId}
        : {};
      const title = values.title.trim();

      if (editing) {
        await updateLesson.mutateAsync({lessonId: editing.id, patch: {title, ...attached}});
        notify.success(copy.saved);
        onClose();
        return;
      }
      if (target?.mode !== 'add') return;
      const lesson = await addLesson.mutateAsync({
        moduleId: target.module.id,
        input: {title, kind: values.kind, ...attached},
      });
      notify.success(copy.added);
      onClose();
      if (lesson.kind === 'survey') onSurveyCreated(lesson.id);
    },
    {fields: FIELDS},
  );

  const current = editing && (editing.video ?? editing.scorm_package);
  const currentIssue = editing && lessonIssue(editing);
  const percent = progress === null ? null : Math.round(progress * 100);

  return (
    <FormDialog
      isOpen={isOpen}
      onOpenChange={open => !open && onClose()}
      title={editing ? copy.editTitle : copy.addTitle}
      subtitle={target?.mode === 'add' ? copy.addSubtitle(target.module.title) : undefined}
      submitLabel={editing ? copy.save : kind === 'survey' ? copy.addSurvey : copy.add}
      onSubmit={submit}
      isSubmitting={isSubmitting}
      width={560}
    >
      <FormErrorBanner message={formError} />
      {!editing && (
        <FormRadioListField
          control={form.control}
          name="kind"
          label={copy.kindLabel}
          options={KIND_OPTIONS}
        />
      )}
      <FormTextField control={form.control} name="title" label={copy.title} hasAutoFocus />

      {uploadKind && current && (
        <VStack gap={1}>
          <Text type="label">{copy.currentFile}</Text>
          <Text>
            {content.catalog.meta(current.original_name, formatBytes(current.size_bytes))}
          </Text>
          {currentIssue && <LessonIssueBadge issue={currentIssue} />}
          {current.error && (
            <Text type="supporting" color="secondary">
              {copy.fileError(current.error)}
            </Text>
          )}
        </VStack>
      )}
      {uploadKind && (
        <FileInput
          label={editing ? copy.replaceFile[uploadKind] : copy.file[uploadKind]}
          description={editing ? copy.replaceHint : copy.kinds[uploadKind].description}
          mode="dropzone"
          accept={acceptFor(uploadKind)}
          value={file}
          onChange={choose}
          isDisabled={isSubmitting}
          status={fileError ? {type: 'error', message: fileError} : undefined}
        />
      )}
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
