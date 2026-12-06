import {useState, type FormEvent} from 'react';
import {MultiSelector} from '@astryxdesign/core/MultiSelector';
import {Text} from '@astryxdesign/core/Text';
import {content} from '@/content/vi';
import {FormDialog} from '@/shared/components/data';
import {FormErrorBanner} from '@/shared/components/form';
import {useNotify} from '@/shared/hooks/useNotify';
import {useResetOnOpen} from '@/shared/hooks/useResetOnOpen';
import {getErrorMessage} from '@/shared/utils/errorMessage';
import {useCatalogGroups, useSetCourseGroups} from '../api/queries';
import type {CatalogCourse} from '../model/types';

const copy = content.catalog.courseGroups;

export interface CourseGroupsDialogProps {
  course: CatalogCourse;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

/**
 * Master admins choose the groups that take this course. A group keeps its own topics and
 * settings while the course stays with it; new groups start from the course's defaults.
 */
export function CourseGroupsDialog({course, isOpen, onOpenChange}: CourseGroupsDialogProps) {
  const notify = useNotify();
  const groups = useCatalogGroups();
  const setGroups = useSetCourseGroups(course.id);
  const [selected, setSelected] = useState<string[]>([]);
  const [failure, setFailure] = useState<unknown>(null);
  useResetOnOpen(isOpen, () => {
    setSelected(course.groups.map(group => group.id));
    setFailure(null);
  });

  const options = groups.data?.results ?? [];
  const removed = course.groups.filter(group => !selected.includes(group.id)).map(g => g.name);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try {
      await setGroups.mutateAsync(selected);
      notify.success(copy.success);
      onOpenChange(false);
    } catch (error) {
      setFailure(error);
    }
  };

  return (
    <FormDialog
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      title={copy.title}
      subtitle={copy.subtitle}
      submitLabel={copy.submit}
      onSubmit={submit}
      isSubmitting={setGroups.isPending}
      width={560}
    >
      <FormErrorBanner
        message={
          failure ? getErrorMessage(failure) : groups.error ? getErrorMessage(groups.error) : null
        }
      />
      <MultiSelector
        label={copy.field}
        placeholder={copy.placeholder}
        searchPlaceholder={copy.searchPlaceholder}
        emptyText={copy.empty}
        hasSearch
        triggerDisplay="labels"
        isLoading={groups.isPending}
        options={options.map(group => ({
          value: group.id,
          label: group.name,
          description: group.course_admin
            ? copy.courseAdmin(group.course_admin.full_name)
            : copy.noCourseAdmin,
        }))}
        value={selected}
        onChange={setSelected}
        status={
          removed.length
            ? {type: 'warning', message: copy.removeWarning(content.staff.names(removed))}
            : undefined
        }
      />
      {selected.length === 0 && (
        <Text type="supporting" color="secondary">
          {content.catalog.counts.groups(0)}
        </Text>
      )}
    </FormDialog>
  );
}
