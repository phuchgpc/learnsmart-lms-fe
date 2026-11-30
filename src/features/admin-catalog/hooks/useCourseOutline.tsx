import {useState} from 'react';
import {content} from '@/content/vi';
import {ConfirmDialog} from '@/shared/components/data';
import {useNotify} from '@/shared/hooks/useNotify';
import {
  useAddModule,
  useDeleteLesson,
  useDeleteModule,
  useRenameModule,
  useRetryVideo,
  useSetCourseStructure,
} from '../api/queries';
import {LessonDialog, type LessonDialogTarget} from '../components/LessonDialog';
import {ModuleTitleDialog} from '../components/ModuleTitleDialog';
import {MoveLessonDialog} from '../components/MoveLessonDialog';
import type {LessonAction, ModuleAction} from '../config/lessonActions';
import {moveLessonToModule, moveModule, reorderLesson} from '../model/structure';
import type {CatalogCourse, CatalogLesson, CatalogModule} from '../model/types';

type ModuleDialog = {mode: 'add'} | {mode: 'rename'; module: CatalogModule} | null;
type Confirming = {kind: 'module'; module: CatalogModule} | {kind: 'lesson'; lesson: CatalogLesson};

const copy = content.catalog;

/**
 * Everything the course outline can do: modules (add, rename, move, delete), lessons (add,
 * edit, reorder, move, retry, delete). Render `dialogs` once on the page.
 */
export function useCourseOutline(
  course: CatalogCourse | undefined,
  {onSurveyCreated}: {onSurveyCreated: (lessonId: string) => void},
) {
  const courseId = course?.id ?? '';
  const modules = course?.modules ?? [];
  const notify = useNotify();
  const [moduleDialog, setModuleDialog] = useState<ModuleDialog>(null);
  const [lessonDialog, setLessonDialog] = useState<LessonDialogTarget | null>(null);
  const [moving, setMoving] = useState<CatalogLesson | null>(null);
  const [confirming, setConfirming] = useState<Confirming | null>(null);

  const addModule = useAddModule(courseId);
  const renameModule = useRenameModule(courseId);
  const deleteModule = useDeleteModule(courseId);
  const deleteLesson = useDeleteLesson(courseId);
  const retryVideo = useRetryVideo(courseId);
  const setStructure = useSetCourseStructure(courseId);

  // Shown at once, rolled back with a message if refused (e.g. another admin changed it).
  const saveOrder = (next: CatalogModule[], message?: string) =>
    setStructure.mutate(next, {
      onSuccess: () => message && notify.success(message),
      onError: notify.error,
    });

  const onReorderLesson = (lessonId: string, to: number) =>
    saveOrder(reorderLesson(modules, lessonId, to));

  const onModuleAction = (action: ModuleAction, module: CatalogModule) => {
    switch (action) {
      case 'rename':
        return setModuleDialog({mode: 'rename', module});
      case 'moveUp':
      case 'moveDown':
        return saveOrder(moveModule(modules, module.id, action === 'moveUp' ? -1 : 1));
      case 'remove':
        return setConfirming({kind: 'module', module});
    }
  };

  const onLessonAction = (action: LessonAction, lesson: CatalogLesson) => {
    switch (action) {
      case 'edit':
        return setLessonDialog({mode: 'edit', lesson});
      case 'editSurvey':
        return; // a link to the survey editor
      case 'retry':
        if (!lesson.video) return;
        return retryVideo.mutate(lesson.video.id, {
          onSuccess: () => notify.success(copy.lesson.retried),
          onError: notify.error,
        });
      case 'move':
        return setMoving(lesson);
      case 'remove':
        return setConfirming({kind: 'lesson', lesson});
    }
  };

  const confirm = async () => {
    if (!confirming) return;
    try {
      if (confirming.kind === 'module') {
        await deleteModule.mutateAsync(confirming.module.id);
        notify.success(copy.module.confirmRemove.done);
      } else {
        await deleteLesson.mutateAsync(confirming.lesson.id);
        notify.success(copy.lesson.confirmRemove.done);
      }
    } catch (error) {
      notify.error(error);
    } finally {
      setConfirming(null);
    }
  };

  const confirmCopy =
    confirming?.kind === 'module'
      ? {
          title: copy.module.confirmRemove.title(confirming.module.title),
          description: copy.module.confirmRemove.description(confirming.module.lessons.length),
          action: copy.module.confirmRemove.action,
        }
      : {
          title: confirming ? copy.lesson.confirmRemove.title(confirming.lesson.title) : '',
          description: copy.lesson.confirmRemove.description,
          action: copy.lesson.confirmRemove.action,
        };

  const dialogs = (
    <>
      <ModuleTitleDialog
        isOpen={moduleDialog !== null}
        onOpenChange={isOpen => !isOpen && setModuleDialog(null)}
        currentTitle={moduleDialog?.mode === 'rename' ? moduleDialog.module.title : undefined}
        onSubmit={async title => {
          if (moduleDialog?.mode === 'rename') {
            await renameModule.mutateAsync({moduleId: moduleDialog.module.id, title});
            notify.success(copy.module.renamed);
          } else {
            await addModule.mutateAsync(title);
            notify.success(copy.module.added);
          }
        }}
      />
      <LessonDialog
        courseId={courseId}
        target={lessonDialog}
        onClose={() => setLessonDialog(null)}
        onSurveyCreated={onSurveyCreated}
      />
      <MoveLessonDialog
        lesson={moving}
        modules={modules}
        onClose={() => setMoving(null)}
        onMove={(lesson, moduleId) =>
          saveOrder(moveLessonToModule(modules, lesson.id, moduleId), copy.lesson.move.done)
        }
      />
      <ConfirmDialog
        isOpen={confirming !== null}
        onOpenChange={isOpen => !isOpen && setConfirming(null)}
        title={confirmCopy.title}
        description={confirmCopy.description}
        actionLabel={confirmCopy.action}
        onConfirm={confirm}
        isLoading={deleteModule.isPending || deleteLesson.isPending}
      />
    </>
  );

  return {
    onModuleAction,
    onLessonAction,
    onReorderLesson,
    onAddModule: () => setModuleDialog({mode: 'add'}),
    onAddLesson: (module: CatalogModule) => setLessonDialog({mode: 'add', module}),
    dialogs,
  };
}
