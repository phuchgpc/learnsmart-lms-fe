import {useEffect, useEffectEvent} from 'react';
import {zodResolver} from '@hookform/resolvers/zod';
import {Text} from '@astryxdesign/core/Text';
import {BookOpen} from 'lucide-react';
import {useForm} from 'react-hook-form';
import {content} from '@/content/vi';
import {FormDialog} from '@/shared/components/data';
import {
  FormErrorBanner,
  FormSwitchField,
  FormTextAreaField,
  FormTextField,
} from '@/shared/components/form';
import {useFormSubmit} from '@/shared/hooks/useFormSubmit';
import {useNotify} from '@/shared/hooks/useNotify';
import {
  useCreateCourse,
  useDeleteCourseThumbnail,
  useUpdateCourse,
  useUploadCourseThumbnail,
} from '../api/queries';
import {useImageDraft} from '../hooks/useImageDraft';
import {courseInfoSchema, type CourseInfoValues} from '../model/schemas';
import type {CatalogCourse} from '../model/types';
import {ImageDraftField} from './ImageDraftField';

const FIELDS = ['title', 'description'] as const;
const copy = content.catalog.courseInfo;

export interface CourseInfoDialogProps {
  /** The course to edit; omit to create one (title and description only). */
  course?: CatalogCourse;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onCreated?: (course: CatalogCourse) => void;
}

/** New course, or the title, description and thumbnail of an existing one. */
export function CourseInfoDialog({course, isOpen, onOpenChange, onCreated}: CourseInfoDialogProps) {
  const notify = useNotify();
  const courseId = course?.id ?? '';
  const createCourse = useCreateCourse();
  const updateCourse = useUpdateCourse(courseId);
  const uploadThumbnail = useUploadCourseThumbnail(courseId);
  const deleteThumbnail = useDeleteCourseThumbnail(courseId);
  const thumbnail = useImageDraft(isOpen, course?.thumbnail_url ?? null);

  const savedValues = (): CourseInfoValues => ({
    title: course?.title ?? '',
    description: course?.description ?? '',
    isRequired: course?.is_required ?? false,
    isSequential: course?.is_sequential ?? false,
  });
  const form = useForm<CourseInfoValues>({
    resolver: zodResolver(courseInfoSchema),
    defaultValues: savedValues(),
  });
  // Start from the saved values each time the dialog opens (not when the course refetches).
  const resetToSaved = useEffectEvent(() => form.reset(savedValues()));
  useEffect(() => {
    if (isOpen) resetToSaved();
  }, [isOpen]);

  const {submit, formError, isSubmitting} = useFormSubmit(
    form,
    async values => {
      const input = {
        title: values.title.trim(),
        description: values.description.trim(),
        is_required: values.isRequired,
        is_sequential: values.isSequential,
      };
      if (!course) {
        const created = await createCourse.mutateAsync(input);
        notify.success(copy.created);
        onOpenChange(false);
        onCreated?.(created);
        return;
      }
      if (
        input.title !== course.title ||
        input.description !== course.description ||
        input.is_required !== course.is_required ||
        input.is_sequential !== course.is_sequential
      ) {
        await updateCourse.mutateAsync(input);
      }
      if (thumbnail.change === 'upload' && thumbnail.file) {
        await uploadThumbnail.mutateAsync(thumbnail.file);
      } else if (thumbnail.change === 'remove') {
        await deleteThumbnail.mutateAsync();
      }
      notify.success(copy.saved);
      onOpenChange(false);
    },
    {fields: FIELDS},
  );

  return (
    <FormDialog
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      title={course ? copy.editTitle : copy.createTitle}
      subtitle={course ? undefined : copy.createSubtitle}
      submitLabel={course ? copy.save : copy.create}
      onSubmit={submit}
      isSubmitting={isSubmitting}
      width={560}
    >
      <FormErrorBanner message={formError} />
      <FormTextField control={form.control} name="title" label={copy.title} hasAutoFocus />
      <FormTextAreaField
        control={form.control}
        name="description"
        label={copy.description}
        description={copy.descriptionHint}
        rows={3}
      />
      <FormSwitchField
        control={form.control}
        name="isRequired"
        label={copy.isRequired}
        description={copy.isRequiredHint}
      />
      <FormSwitchField
        control={form.control}
        name="isSequential"
        label={copy.isSequential}
        description={copy.isSequentialHint}
      />
      {course && course.group_count > 0 && (
        <Text type="supporting" color="secondary">
          {copy.defaultsNote(course.group_count)}
        </Text>
      )}
      {course && (
        <ImageDraftField
          draft={thumbnail}
          label={copy.thumbnail}
          hint={copy.thumbnailHint}
          removeLabel={copy.removeThumbnail}
          fallbackIcon={BookOpen}
        />
      )}
    </FormDialog>
  );
}
