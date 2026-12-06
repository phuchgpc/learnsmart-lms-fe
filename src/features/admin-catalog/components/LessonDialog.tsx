import {useEffect, useEffectEvent, useState} from 'react';
import {SegmentedControl, SegmentedControlItem} from '@astryxdesign/core/SegmentedControl';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {zodResolver} from '@hookform/resolvers/zod';
import {useForm, useWatch} from 'react-hook-form';
import {content} from '@/content/vi';
import {formatBytes} from '@/lib/format/number';
import {AppIcon} from '@/shared/components';
import {FormDialog} from '@/shared/components/data';
import {
  FormErrorBanner,
  FormRadioListField,
  FormSwitchField,
  FormTextField,
} from '@/shared/components/form';
import {useFormSubmit} from '@/shared/hooks/useFormSubmit';
import {useNotify} from '@/shared/hooks/useNotify';
import {useResetOnOpen} from '@/shared/hooks/useResetOnOpen';
import {useAddLesson, useUpdateLesson} from '../api/queries';
import {ADMIN_LESSON_KINDS, uploadKindOf} from '../config/lessonKinds';
import {useContentUpload} from '../hooks/useContentUpload';
import {useResourceSearch} from '../hooks/useResourceSearch';
import {lessonIssue} from '../model/readiness';
import {lessonInfoSchema, type LessonInfoValues} from '../model/schemas';
import type {CatalogLesson, CatalogModule, CatalogResource, UploadKind} from '../model/types';
import {ContentFileField} from './ContentFileField';
import {LessonIssueBadge} from './LessonIssueBadge';
import {ResourcePicker} from './ResourcePicker';

const FIELDS = ['title', 'kind'] as const;
const copy = content.catalog.lesson;

const KIND_OPTIONS = ADMIN_LESSON_KINDS.map(kind => ({
  value: kind.kind,
  label: kind.label,
  description: kind.description,
  startContent: <AppIcon icon={kind.icon} />,
}));

/** Where the lesson's file comes from: a new upload, or one already in the library. */
const SOURCES = ['upload', 'library'] as const;
type FileSource = (typeof SOURCES)[number];

const attach = (kind: UploadKind, id: string) =>
  kind === 'video' ? {video_id: id} : {scorm_package_id: id};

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
 * Add a lesson (kind, title, its file) or edit one (title, replace the file). The file is a new
 * upload — straight to storage with progress, cancelled when the dialog closes — or a ready
 * one picked from the library.
 */
export function LessonDialog({courseId, target, onClose, onSurveyCreated}: LessonDialogProps) {
  const notify = useNotify();
  const isOpen = target !== null;
  const editing = target?.mode === 'edit' ? target.lesson : null;
  const addLesson = useAddLesson(courseId);
  const updateLesson = useUpdateLesson(courseId);

  const form = useForm<LessonInfoValues>({
    resolver: zodResolver(lessonInfoSchema),
    defaultValues: {kind: 'video', title: '', isRequired: false},
  });
  const kind = useWatch({control: form.control, name: 'kind'});
  const uploadKind = uploadKindOf(editing?.kind ?? kind);
  const current = editing && (editing.video ?? editing.scorm_package);

  const upload = useContentUpload(uploadKind, isOpen);
  const searchSource = useResourceSearch(uploadKind, current?.id);
  const [source, setSource] = useState<FileSource>('upload');
  const [picked, setPicked] = useState<CatalogResource | null>(null);
  const [pickError, setPickError] = useState<string | null>(null);

  useResetOnOpen(isOpen, () => {
    setSource('upload');
    setPicked(null);
    setPickError(null);
  });
  // A file picked for another kind of lesson does not carry over.
  const [pickedKind, setPickedKind] = useState(uploadKind);
  if (pickedKind !== uploadKind) {
    setPickedKind(uploadKind);
    setPicked(null);
    setPickError(null);
  }
  const resetForm = useEffectEvent(() =>
    form.reset({
      kind: editing?.kind ?? 'video',
      title: editing?.title ?? '',
      isRequired: editing?.is_required ?? false,
    }),
  );
  useEffect(() => {
    if (isOpen) resetForm();
  }, [isOpen]);

  /** The upload to attach: {} keeps the current one; null stops (missing, or cancelled). */
  const contentToAttach = async (): Promise<object | null> => {
    if (!uploadKind) return {};
    if (source === 'library') {
      if (picked) return attach(uploadKind, picked.id);
      if (editing) return {};
      setPickError(copy.validation.pickRequired[uploadKind]);
      return null;
    }
    if (!editing && !upload.file) {
      upload.setError(copy.validation.fileRequired[uploadKind]);
      return null;
    }
    if (upload.error) return null;
    const uploadedId = await upload.upload();
    if (uploadedId === null) return null;
    return uploadedId ? attach(uploadKind, uploadedId) : {};
  };

  const {submit, formError, isSubmitting} = useFormSubmit(
    form,
    async values => {
      const attached = await contentToAttach();
      if (attached === null) return;
      const title = values.title.trim();
      // Only a video can be required (no skipping ahead).
      const required =
        (editing?.kind ?? values.kind) === 'video' ? {is_required: values.isRequired} : {};

      if (editing) {
        await updateLesson.mutateAsync({
          lessonId: editing.id,
          patch: {title, ...required, ...attached},
        });
        notify.success(copy.saved);
        onClose();
        return;
      }
      if (target?.mode !== 'add') return;
      const lesson = await addLesson.mutateAsync({
        moduleId: target.module.id,
        input: {title, kind: values.kind, ...required, ...attached},
      });
      notify.success(copy.added);
      onClose();
      if (lesson.kind === 'survey') onSurveyCreated(lesson.id);
    },
    {fields: FIELDS},
  );

  const currentIssue = editing && lessonIssue(editing);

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
      {(editing?.kind ?? kind) === 'video' && (
        <FormSwitchField
          control={form.control}
          name="isRequired"
          label={copy.isRequired}
          description={copy.isRequiredHint}
        />
      )}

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
        <VStack gap={3}>
          <SegmentedControl
            label={copy.source.label}
            value={source}
            onChange={value => setSource(value as FileSource)}
            isDisabled={isSubmitting}
          >
            {SOURCES.map(option => (
              <SegmentedControlItem key={option} value={option} label={copy.source[option]} />
            ))}
          </SegmentedControl>
          {source === 'upload' ? (
            <ContentFileField
              kind={uploadKind}
              upload={upload}
              label={editing ? copy.replaceFile[uploadKind] : copy.file[uploadKind]}
              description={editing ? copy.replaceHint : copy.kinds[uploadKind].description}
              isDisabled={isSubmitting}
            />
          ) : (
            <ResourcePicker
              kind={uploadKind}
              searchSource={searchSource}
              value={picked}
              onChange={resource => {
                setPicked(resource);
                setPickError(null);
              }}
              error={pickError}
              isDisabled={isSubmitting}
            />
          )}
        </VStack>
      )}
    </FormDialog>
  );
}
