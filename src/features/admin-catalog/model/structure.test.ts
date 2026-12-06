import {describe, expect, it} from 'vitest';
import {moveLessonToModule, moveModule, reorderLesson, toStructure} from './structure';
import type {CatalogLesson, CatalogModule} from './types';

const lesson = (id: string): CatalogLesson => ({
  id,
  title: id,
  kind: 'video',
  order: 0,
  is_required: false,
  video: null,
  scorm_package: null,
  survey: null,
});

const modules: CatalogModule[] = [
  {id: 'm1', title: 'Một', order: 1, lessons: [lesson('a'), lesson('b'), lesson('c')]},
  {id: 'm2', title: 'Hai', order: 2, lessons: [lesson('d')]},
];

const shape = (list: CatalogModule[]) => toStructure(list).modules;

describe('course structure', () => {
  it('reorders a lesson inside its module and renumbers', () => {
    const next = reorderLesson(modules, 'c', 0);
    expect(shape(next)).toEqual([
      {id: 'm1', lesson_ids: ['c', 'a', 'b']},
      {id: 'm2', lesson_ids: ['d']},
    ]);
    expect(next[0]?.lessons.map(item => item.order)).toEqual([1, 2, 3]);
  });

  it('moves a lesson to the end of another module', () => {
    expect(shape(moveLessonToModule(modules, 'a', 'm2'))).toEqual([
      {id: 'm1', lesson_ids: ['b', 'c']},
      {id: 'm2', lesson_ids: ['d', 'a']},
    ]);
  });

  it('moves modules up and down, staying inside the list', () => {
    expect(shape(moveModule(modules, 'm2', -1)).map(item => item.id)).toEqual(['m2', 'm1']);
    expect(shape(moveModule(modules, 'm2', 1)).map(item => item.id)).toEqual(['m1', 'm2']);
  });
});
