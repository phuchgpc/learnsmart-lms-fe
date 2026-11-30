import {useState} from 'react';
import {content} from '@/content/vi';
import {ConfirmDialog} from '@/shared/components/data';
import {useNotify} from '@/shared/hooks/useNotify';
import {useDeleteCourse} from '../api/queries';
import type {CatalogCourseSummary} from '../model/types';

const copy = content.catalog.confirmRemoveCourse;

/** Delete a course after a confirmation. Render `dialog` once on the page. */
export function useRemoveCourse({onRemoved}: {onRemoved?: () => void} = {}) {
  const notify = useNotify();
  const deleteCourse = useDeleteCourse();
  const [removing, setRemoving] = useState<CatalogCourseSummary | null>(null);

  const confirm = async () => {
    if (!removing) return;
    try {
      await deleteCourse.mutateAsync(removing.id);
      notify.success(copy.done);
      onRemoved?.();
    } catch (error) {
      notify.error(error);
    } finally {
      setRemoving(null);
    }
  };

  const dialog = (
    <ConfirmDialog
      isOpen={removing !== null}
      onOpenChange={isOpen => !isOpen && setRemoving(null)}
      title={removing ? copy.title(removing.title) : ''}
      description={copy.description}
      actionLabel={copy.action}
      onConfirm={confirm}
      isLoading={deleteCourse.isPending}
    />
  );

  return {request: setRemoving, dialog};
}
