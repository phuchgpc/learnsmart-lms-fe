import {endpoints} from '@/lib/api/endpoints';
import {toPageQuery, type PageParams, type Paginated} from '@/lib/api/pagination';
import {apiRequest} from '@/lib/api/request';
import type {Group, GroupCourse, GroupCourseListParams, GroupUpdate, Topic} from '../model/types';

/**
 * Integration doc §8.1, §8.3, §8.4. No access or wrong id → 404 `group_not_found`;
 * a plain member calling a management action → 403 `permission_denied`.
 */
export const groupsApi = {
  // §8.1 Groups — the ones the user administers or is an active member of.
  listGroups(page: PageParams = {}) {
    return apiRequest<Paginated<Group>>(endpoints.groups, {query: toPageQuery(page)});
  },
  getGroup(groupId: string) {
    return apiRequest<Group>(endpoints.group(groupId));
  },
  /** 409 `group_name_taken`. */
  updateGroup(groupId: string, changes: GroupUpdate) {
    return apiRequest<Group>(endpoints.group(groupId), {method: 'PATCH', body: changes});
  },
  /** multipart field `image`; never set Content-Type by hand (the browser adds the boundary). */
  uploadCover(groupId: string, image: File) {
    const body = new FormData();
    body.append('image', image);
    return apiRequest<Group>(endpoints.groupCover(groupId), {method: 'POST', body});
  },
  deleteCover(groupId: string) {
    return apiRequest<void>(endpoints.groupCover(groupId), {method: 'DELETE'});
  },

  // §8.3 Topics — labels for the group's courses.
  listTopics(groupId: string, page: PageParams = {}) {
    return apiRequest<Paginated<Topic>>(endpoints.groupTopics(groupId), {
      query: toPageQuery(page),
    });
  },
  /** 409 `topic_exists`. */
  createTopic(groupId: string, name: string) {
    return apiRequest<Topic>(endpoints.groupTopics(groupId), {method: 'POST', body: {name}});
  },
  renameTopic(groupId: string, topicId: string, name: string) {
    return apiRequest<Topic>(endpoints.groupTopic(groupId, topicId), {
      method: 'PATCH',
      body: {name},
    });
  },
  deleteTopic(groupId: string, topicId: string) {
    return apiRequest<void>(endpoints.groupTopic(groupId, topicId), {method: 'DELETE'});
  },

  // §8.4 Courses assigned to the group (assignment itself happens in Django Admin).
  listGroupCourses(groupId: string, {topic, search, ...page}: GroupCourseListParams = {}) {
    return apiRequest<Paginated<GroupCourse>>(endpoints.groupCourses(groupId), {
      query: {topic, search, ...toPageQuery(page)},
    });
  },
  /** Replaces the course's topics ([] clears them). 400 `topic_not_in_group`. */
  setCourseTopics(groupId: string, courseId: string, topicIds: string[]) {
    return apiRequest<GroupCourse>(endpoints.groupCourse(groupId, courseId), {
      method: 'PATCH',
      body: {topic_ids: topicIds},
    });
  },
};
