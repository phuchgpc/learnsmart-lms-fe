import {useState} from 'react';
import {content} from '@/content/vi';
import {ConfirmDialog} from '@/shared/components/data';
import {useNotify} from '@/shared/hooks/useNotify';
import {useSetCoursePublished} from '../api/queries';
import {CourseInfoDialog} from '../components/CourseInfoDialog';
import {PublishBlockedDialog} from '../components/PublishBlockedDialog';
import {courseIssues, isPublishable} from '../model/readiness';
import type {CatalogCourse} from '../model/types';
import {useRemoveCourse} from './useRemoveCourse';

export type CourseAction = 'editInfo' | 'publish' | 'unpublish' | 'remove';

const copy = content.catalog;

/**
 * The course page's own actions. Publishing a course that is not ready explains why instead
 * of asking the server. Render `dialogs` once on the page.
 */
export function useCourseActions(
  course: CatalogCourse | undefined,
  {onRemoved}: {onRemoved: () => void},
) {
  const notify = useNotify();
  const setPublished = useSetCoursePublished(course?.id ?? '');
  const remove = useRemoveCourse({onRemoved});
  const [isEditing, setIsEditing] = useState(false);
  const [dialog, setDialog] = useState<'publish' | 'blocked' | 'unpublish' | null>(null);

  const run = (action: CourseAction) => {
    if (!course) return;
    switch (action) {
      case 'editInfo':
        return setIsEditing(true);
      case 'publish':
        return setDialog(isPublishable(course) ? 'publish' : 'blocked');
      case 'unpublish':
        return setDialog('unpublish');
      case 'remove':
        return remove.request(course);
    }
  };

  const confirmPublished = async (isPublished: boolean) => {
    try {
      await setPublished.mutateAsync(isPublished);
      notify.success(isPublished ? copy.publish.done : copy.unpublish.done);
    } catch (error) {
      notify.error(error);
    } finally {
      setDialog(null);
    }
  };

  const closeDialog = (isOpen: boolean) => !isOpen && setDialog(null);

  const dialogs = course && (
    <>
      <CourseInfoDialog course={course} isOpen={isEditing} onOpenChange={setIsEditing} />
      <PublishBlockedDialog
        isOpen={dialog === 'blocked'}
        onOpenChange={closeDialog}
        issues={courseIssues(course)}
      />
      <ConfirmDialog
        isOpen={dialog === 'publish'}
        onOpenChange={closeDialog}
        title={copy.publish.title}
        description={copy.publish.description}
        actionLabel={copy.publish.action}
        onConfirm={() => confirmPublished(true)}
        isLoading={setPublished.isPending}
        isDestructive={false}
      />
      <ConfirmDialog
        isOpen={dialog === 'unpublish'}
        onOpenChange={closeDialog}
        title={copy.unpublish.title}
        description={copy.unpublish.description}
        actionLabel={copy.unpublish.action}
        onConfirm={() => confirmPublished(false)}
        isLoading={setPublished.isPending}
      />
      {remove.dialog}
    </>
  );

  return {run, isPublishing: setPublished.isPending, dialogs};
}
