import {useState, type FormEvent} from 'react';
import {MultiSelector} from '@astryxdesign/core/MultiSelector';
import {Text} from '@astryxdesign/core/Text';
import {content} from '@/content/vi';
import {FormDialog} from '@/shared/components/data';
import {useResetOnOpen} from '@/shared/hooks/useResetOnOpen';
import type {CatalogCourseSummary} from '../model/types';

const copy = content.catalog.paths.add;

export interface AddPathCoursesDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  /** Courses the user may add (theirs, not in the path yet). */
  courses: readonly CatalogCourseSummary[];
  onAdd: (courseIds: string[]) => void;
}

/** Pick courses to append to the learning path. */
export function AddPathCoursesDialog({
  isOpen,
  onOpenChange,
  courses,
  onAdd,
}: AddPathCoursesDialogProps) {
  const [selected, setSelected] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  useResetOnOpen(isOpen, () => {
    setSelected([]);
    setError(null);
  });

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (selected.length === 0) {
      setError(copy.required);
      return;
    }
    onAdd(selected);
    onOpenChange(false);
  };

  return (
    <FormDialog
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      title={copy.title}
      subtitle={copy.subtitle}
      submitLabel={copy.submit}
      onSubmit={submit}
      width={560}
    >
      {courses.length === 0 ? (
        <Text color="secondary">{copy.none}</Text>
      ) : (
        <MultiSelector
          label={copy.field}
          placeholder={copy.placeholder}
          searchPlaceholder={copy.searchPlaceholder}
          hasSearch
          triggerDisplay="labels"
          options={courses.map(course => ({value: course.id, label: course.title}))}
          value={selected}
          onChange={value => {
            setSelected(value);
            setError(null);
          }}
          status={error ? {type: 'error', message: error} : undefined}
        />
      )}
    </FormDialog>
  );
}
