import {useState, type FormEvent} from 'react';
import {MultiSelector} from '@astryxdesign/core/MultiSelector';
import {content} from '@/content/vi';
import {FormDialog} from '@/shared/components/data';
import {FormErrorBanner} from '@/shared/components/form';
import {useNotify} from '@/shared/hooks/useNotify';
import {getErrorMessage} from '@/shared/utils/errorMessage';
import {useUpdateGroupCourse} from '../api/queries';
import type {GroupCourse, Topic} from '../model/types';

export interface CourseTopicsDialogProps {
  groupId: string;
  /** Course being edited; null closes the dialog. */
  course: GroupCourse | null;
  topics: readonly Topic[];
  onClose: () => void;
}

/** Replace a course's topics (an empty selection removes them all). */
export function CourseTopicsDialog({groupId, course, topics, onClose}: CourseTopicsDialogProps) {
  const copy = content.admin.courses.courseTopics;
  const notify = useNotify();
  const setTopics = useUpdateGroupCourse(groupId);
  const [selected, setSelected] = useState<string[]>([]);
  const [failure, setFailure] = useState<unknown>(null);

  // Start from the course's saved topics whenever another course is opened.
  const [shownCourse, setShownCourse] = useState(course);
  if (course !== shownCourse) {
    setShownCourse(course);
    setSelected(course?.topics.map(topic => topic.id) ?? []);
    setFailure(null);
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!course) return;
    try {
      await setTopics.mutateAsync({courseId: course.id, changes: {topic_ids: selected}});
      notify.success(copy.success);
      onClose();
    } catch (error) {
      setFailure(error);
    }
  };

  return (
    <FormDialog
      isOpen={course !== null}
      onOpenChange={isOpen => !isOpen && onClose()}
      title={copy.title}
      subtitle={course?.title}
      submitLabel={copy.submit}
      onSubmit={submit}
      isSubmitting={setTopics.isPending}
    >
      <FormErrorBanner message={failure ? getErrorMessage(failure) : null} />
      <MultiSelector
        label={copy.field}
        placeholder={copy.placeholder}
        options={topics.map(topic => ({value: topic.id, label: topic.name}))}
        value={selected}
        onChange={setSelected}
        triggerDisplay="badges"
        hasSearch={topics.length > 8}
      />
    </FormDialog>
  );
}
