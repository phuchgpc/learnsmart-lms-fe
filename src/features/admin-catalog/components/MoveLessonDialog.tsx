import {useState, type FormEvent} from 'react';
import {Selector} from '@astryxdesign/core/Selector';
import {content} from '@/content/vi';
import {FormDialog} from '@/shared/components/data';
import {useResetOnOpen} from '@/shared/hooks/useResetOnOpen';
import type {CatalogLesson, CatalogModule} from '../model/types';

const copy = content.catalog.lesson.move;

export interface MoveLessonDialogProps {
  lesson: CatalogLesson | null;
  modules: readonly CatalogModule[];
  onClose: () => void;
  onMove: (lesson: CatalogLesson, moduleId: string) => void;
}

/** Move a lesson to the end of another module of the course. */
export function MoveLessonDialog({lesson, modules, onClose, onMove}: MoveLessonDialogProps) {
  const isOpen = lesson !== null;
  const options = modules
    .filter(module => !module.lessons.some(item => item.id === lesson?.id))
    .map(module => ({value: module.id, label: module.title}));
  const [target, setTarget] = useState<string | null>(null);
  useResetOnOpen(isOpen, () => setTarget(options[0]?.value ?? null));

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!lesson || !target) return;
    onMove(lesson, target);
    onClose();
  };

  return (
    <FormDialog
      isOpen={isOpen}
      onOpenChange={open => !open && onClose()}
      title={copy.title}
      subtitle={lesson ? copy.subtitle(lesson.title) : undefined}
      submitLabel={copy.submit}
      onSubmit={submit}
    >
      <Selector
        label={copy.field}
        options={options}
        value={target ?? undefined}
        onChange={value => setTarget(value)}
        width="100%"
      />
    </FormDialog>
  );
}
