import {endpoints} from '@/lib/api/endpoints';
import {toPageQuery, type Paginated} from '@/lib/api/pagination';
import {apiRequest} from '@/lib/api/request';
import type {
  CatalogLearningPath,
  LearningPathInfoInput,
  LearningPathListParams,
} from '../model/types';

/**
 * Learning paths (proposed, mock only): each group owns its paths; the group's admin and course
 * staff manage them. Another group's path is a 404 `learning_path_not_found`.
 */
export const learningPathsApi = {
  list(groupId: string, {search, ...page}: LearningPathListParams = {}) {
    return apiRequest<Paginated<CatalogLearningPath>>(endpoints.groupLearningPaths(groupId), {
      query: {search, ...toPageQuery(page)},
    });
  },

  /** 404 `learning_path_not_found`. */
  get(groupId: string, pathId: string) {
    return apiRequest<CatalogLearningPath>(endpoints.groupLearningPath(groupId, pathId));
  },

  create(groupId: string, input: LearningPathInfoInput) {
    return apiRequest<CatalogLearningPath>(endpoints.groupLearningPaths(groupId), {
      method: 'POST',
      body: input,
    });
  },

  update(groupId: string, pathId: string, input: Partial<LearningPathInfoInput>) {
    return apiRequest<CatalogLearningPath>(endpoints.groupLearningPath(groupId, pathId), {
      method: 'PATCH',
      body: input,
    });
  },

  remove(groupId: string, pathId: string) {
    return apiRequest<void>(endpoints.groupLearningPath(groupId, pathId), {method: 'DELETE'});
  },

  /**
   * The courses in order (replaces the list). Only courses given to the group: 400
   * `validation_error` on `course_ids` otherwise.
   */
  setCourses(groupId: string, pathId: string, courseIds: string[]) {
    return apiRequest<CatalogLearningPath>(endpoints.groupLearningPathCourses(groupId, pathId), {
      method: 'PUT',
      body: {course_ids: courseIds},
    });
  },

  uploadCover(groupId: string, pathId: string, image: File) {
    const body = new FormData();
    body.append('image', image);
    return apiRequest<CatalogLearningPath>(endpoints.groupLearningPathCover(groupId, pathId), {
      method: 'POST',
      body,
    });
  },

  deleteCover(groupId: string, pathId: string) {
    return apiRequest<void>(endpoints.groupLearningPathCover(groupId, pathId), {
      method: 'DELETE',
    });
  },
};
