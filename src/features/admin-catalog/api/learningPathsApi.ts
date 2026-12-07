import {endpoints} from '@/lib/api/endpoints';
import {toPageQuery, type Paginated} from '@/lib/api/pagination';
import {apiRequest} from '@/lib/api/request';
import type {
  CatalogLearningPath,
  LearningPathInfoInput,
  LearningPathListParams,
} from '../model/types';

/**
 * Learning paths (proposed catalog API §5): each group owns its paths, and only the group's course
 * admin reaches them (the server scopes every call to that group; another group's path is a 404).
 */
export const learningPathsApi = {
  list({search, ...page}: LearningPathListParams = {}) {
    return apiRequest<Paginated<CatalogLearningPath>>(endpoints.catalogLearningPaths, {
      query: {search, ...toPageQuery(page)},
    });
  },

  /** 404 `learning_path_not_found`. */
  get(pathId: string) {
    return apiRequest<CatalogLearningPath>(endpoints.catalogLearningPath(pathId));
  },

  create(input: LearningPathInfoInput) {
    return apiRequest<CatalogLearningPath>(endpoints.catalogLearningPaths, {
      method: 'POST',
      body: input,
    });
  },

  update(pathId: string, input: Partial<LearningPathInfoInput>) {
    return apiRequest<CatalogLearningPath>(endpoints.catalogLearningPath(pathId), {
      method: 'PATCH',
      body: input,
    });
  },

  remove(pathId: string) {
    return apiRequest<void>(endpoints.catalogLearningPath(pathId), {method: 'DELETE'});
  },

  /**
   * The courses in order (replaces the list). Only courses given to the group: 400
   * `validation_error` on `course_ids` otherwise.
   */
  setCourses(pathId: string, courseIds: string[]) {
    return apiRequest<CatalogLearningPath>(endpoints.catalogLearningPathCourses(pathId), {
      method: 'PUT',
      body: {course_ids: courseIds},
    });
  },

  uploadCover(pathId: string, image: File) {
    const body = new FormData();
    body.append('image', image);
    return apiRequest<CatalogLearningPath>(endpoints.catalogLearningPathCover(pathId), {
      method: 'POST',
      body,
    });
  },

  deleteCover(pathId: string) {
    return apiRequest<void>(endpoints.catalogLearningPathCover(pathId), {method: 'DELETE'});
  },
};
