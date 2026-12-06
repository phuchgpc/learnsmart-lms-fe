import {useState, type FormEvent} from 'react';
import {Divider} from '@astryxdesign/core/Divider';
import {Switch} from '@astryxdesign/core/Switch';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {content} from '@/content/vi';
import {LoadingState} from '@/shared/components';
import {FormDialog} from '@/shared/components/data';
import {FormErrorBanner} from '@/shared/components/form';
import {useNotify} from '@/shared/hooks/useNotify';
import {getErrorMessage} from '@/shared/utils/errorMessage';
import {useGroupCourse, useUpdateGroupCourse} from '../api/queries';
import type {GroupCourse, GroupCourseDetail} from '../model/types';

export interface CourseSettingsDialogProps {
  groupId: string;
  groupName: string;
  /** Course being edited; null closes the dialog. */
  course: GroupCourse | null;
  onClose: () => void;
}

/** Video lessons by module (modules without a video are left out). */
function videoModules(detail: GroupCourseDetail) {
  return detail.modules
    .map(module => ({...module, lessons: module.lessons.filter(l => l.kind === 'video')}))
    .filter(module => module.lessons.length > 0);
}

const requiredMap = (detail: GroupCourseDetail) =>
  Object.fromEntries(
    detail.modules.flatMap(module => module.lessons).map(lesson => [lesson.id, lesson.is_required]),
  );

/**
 * How this group takes a course: required or optional, lessons in order or free, and which
 * videos must be watched through. Saved for this group only; the course itself (and its
 * defaults) belongs to the master admin.
 */
export function CourseSettingsDialog({
  groupId,
  groupName,
  course,
  onClose,
}: CourseSettingsDialogProps) {
  const copy = content.admin.courses.settings;
  const notify = useNotify();
  const update = useUpdateGroupCourse(groupId);
  const detail = useGroupCourse(groupId, course?.id ?? null);
  const [isRequired, setIsRequired] = useState(false);
  const [isSequential, setIsSequential] = useState(false);
  const [lessons, setLessons] = useState<Record<string, boolean>>({});
  const [failure, setFailure] = useState<unknown>(null);

  // Start from the course's saved settings whenever another course is opened…
  const [shownCourse, setShownCourse] = useState(course);
  if (course !== shownCourse) {
    setShownCourse(course);
    setIsRequired(course?.is_required ?? false);
    setIsSequential(course?.is_sequential ?? false);
    setLessons({});
    setFailure(null);
  }
  // …and from its lessons' once they load.
  const [shownDetail, setShownDetail] = useState(detail.data);
  if (detail.data !== shownDetail) {
    setShownDetail(detail.data);
    if (detail.data) setLessons(requiredMap(detail.data));
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!course) return;
    const saved = detail.data ? requiredMap(detail.data) : {};
    const changedLessons = Object.entries(lessons)
      .filter(([id, value]) => saved[id] !== value)
      .map(([id, value]) => ({id, is_required: value}));
    try {
      await update.mutateAsync({
        courseId: course.id,
        changes: {
          is_required: isRequired,
          is_sequential: isSequential,
          ...(changedLessons.length ? {lessons: changedLessons} : {}),
        },
      });
      notify.success(copy.success);
      onClose();
    } catch (error) {
      setFailure(error);
    }
  };

  const modules = detail.data ? videoModules(detail.data) : [];

  return (
    <FormDialog
      isOpen={course !== null}
      onOpenChange={isOpen => !isOpen && onClose()}
      title={copy.title}
      subtitle={course?.title}
      submitLabel={copy.submit}
      onSubmit={submit}
      isSubmitting={update.isPending}
      width={560}
    >
      <FormErrorBanner
        message={
          failure ? getErrorMessage(failure) : detail.error ? getErrorMessage(detail.error) : null
        }
      />
      <Text color="secondary">{copy.note(groupName)}</Text>
      <Switch
        label={copy.isRequired}
        description={copy.isRequiredHint}
        value={isRequired}
        onChange={setIsRequired}
      />
      <Switch
        label={copy.isSequential}
        description={copy.isSequentialHint}
        value={isSequential}
        onChange={setIsSequential}
      />
      <Divider />
      <VStack gap={1}>
        <Text type="label">{copy.lessonsTitle}</Text>
        <Text type="supporting" color="secondary">
          {copy.lessonsHint}
        </Text>
      </VStack>
      {detail.isPending ? (
        <LoadingState />
      ) : modules.length === 0 ? (
        <Text color="secondary">{copy.noVideos}</Text>
      ) : (
        modules.map(module => (
          <VStack key={module.id} gap={2}>
            <Text weight="medium">{module.title}</Text>
            {module.lessons.map(lesson => (
              <Switch
                key={lesson.id}
                label={lesson.title}
                value={lessons[lesson.id] ?? false}
                onChange={value => setLessons(current => ({...current, [lesson.id]: value}))}
              />
            ))}
          </VStack>
        ))
      )}
      <Text type="supporting" color="secondary">
        {copy.resetNote}
      </Text>
    </FormDialog>
  );
}
