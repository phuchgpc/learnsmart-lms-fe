import type {CatalogModule, CourseStructureInput} from './types';

/**
 * Reordering a course's modules and lessons. Each helper returns the new module list (for the
 * optimistic view); `toStructure` turns it into the API payload.
 */

export function toStructure(modules: readonly CatalogModule[]): CourseStructureInput {
  return {
    modules: modules.map(module => ({
      id: module.id,
      lesson_ids: module.lessons.map(lesson => lesson.id),
    })),
  };
}

function renumber(modules: CatalogModule[]): CatalogModule[] {
  return modules.map((module, moduleIndex) => ({
    ...module,
    order: moduleIndex + 1,
    lessons: module.lessons.map((lesson, lessonIndex) => ({...lesson, order: lessonIndex + 1})),
  }));
}

function moveItem<T>(items: readonly T[], from: number, to: number): T[] {
  const next = [...items];
  const [item] = next.splice(from, 1);
  next.splice(Math.max(0, Math.min(to, next.length)), 0, item as T);
  return next;
}

/** A lesson to another place in its module (`to` = index after the move). */
export function reorderLesson(
  modules: readonly CatalogModule[],
  lessonId: string,
  to: number,
): CatalogModule[] {
  return renumber(
    modules.map(module => {
      const from = module.lessons.findIndex(lesson => lesson.id === lessonId);
      return from < 0 ? module : {...module, lessons: moveItem(module.lessons, from, to)};
    }),
  );
}

/** A lesson to the end of another module. */
export function moveLessonToModule(
  modules: readonly CatalogModule[],
  lessonId: string,
  targetModuleId: string,
): CatalogModule[] {
  const lesson = modules.flatMap(module => module.lessons).find(item => item.id === lessonId);
  if (!lesson) return [...modules];
  return renumber(
    modules.map(module => {
      const lessons = module.lessons.filter(item => item.id !== lessonId);
      return module.id === targetModuleId
        ? {...module, lessons: [...lessons, lesson]}
        : {...module, lessons};
    }),
  );
}

/** A module one place up (-1) or down (+1). */
export function moveModule(
  modules: readonly CatalogModule[],
  moduleId: string,
  offset: -1 | 1,
): CatalogModule[] {
  const from = modules.findIndex(module => module.id === moduleId);
  if (from < 0) return [...modules];
  return renumber(moveItem(modules, from, from + offset));
}
