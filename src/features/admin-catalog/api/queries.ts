import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';
import {groupsApi} from '@/features/admin-groups';
import {useAuth, usePermissions} from '@/features/auth';
import {MAX_PAGE_SIZE} from '@/lib/api/pagination';
import {hasPendingWork} from '../model/readiness';
import {hasPendingResources} from '../model/resources';
import type {
  CatalogCourse,
  CatalogCourseListParams,
  CatalogLearningPath,
  CatalogModule,
  CourseInfoInput,
  LearningPathInfoInput,
  LearningPathListParams,
  LessonPatch,
  NewLessonInput,
  PathCourse,
  ResourceListParams,
  UploadKind,
} from '../model/types';
import {catalogApi, type UploadOptions} from './catalogApi';
import {toStructure} from '../model/structure';
import {learningPathsApi} from './learningPathsApi';
import {resourcesApi} from './resourcesApi';

export const catalogKeys = {
  all: ['catalog'] as const,
  courses: (params: CatalogCourseListParams) => [...catalogKeys.all, 'courses', params] as const,
  groups: () => [...catalogKeys.all, 'groups'] as const,
  pathOptions: (scope: string) => [...catalogKeys.all, 'path-options', scope] as const,
  course: (courseId: string) => [...catalogKeys.all, 'course', courseId] as const,
  paths: (params: LearningPathListParams) => [...catalogKeys.all, 'paths', params] as const,
  path: (pathId: string) => [...catalogKeys.all, 'path', pathId] as const,
  resources: (params: ResourceListParams) => [...catalogKeys.all, 'resources', params] as const,
  videoPreview: (videoId: string) => ['video-preview', videoId] as const,
};

/** How often the course page and the library check uploads still encoding / validating. */
const PENDING_POLL_MS = 4000;

/** A change anywhere can show in the lists, paths and the course page: refresh them all. */
const refreshCatalog = (queryClient: QueryClient) =>
  queryClient.invalidateQueries({queryKey: catalogKeys.all});

/* Courses -------------------------------------------------------------------- */

export function useCatalogCourses(params: CatalogCourseListParams) {
  return useQuery({
    queryKey: catalogKeys.courses(params),
    queryFn: () => catalogApi.listCourses(params),
    placeholderData: keepPreviousData,
  });
}

export function useCatalogCourse(courseId: string) {
  return useQuery({
    queryKey: catalogKeys.course(courseId),
    queryFn: () => catalogApi.getCourse(courseId),
    refetchInterval: query =>
      query.state.data && hasPendingWork(query.state.data) ? PENDING_POLL_MS : false,
  });
}

/** Course mutations return the whole course; module / lesson ones return just that part. */
const isCourse = (value: unknown): value is CatalogCourse =>
  typeof value === 'object' && value !== null && 'modules' in value && 'status' in value;

/** Mutations of one course: keep the returned course, then refresh everything else. */
function useCourseMutation<Variables, Result>(
  courseId: string,
  mutationFn: (variables: Variables) => Promise<Result>,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: result => {
      if (isCourse(result)) queryClient.setQueryData(catalogKeys.course(courseId), result);
      return refreshCatalog(queryClient);
    },
  });
}

export function useCreateCourse() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CourseInfoInput) => catalogApi.createCourse(input),
    onSuccess: course => {
      queryClient.setQueryData(catalogKeys.course(course.id), course);
      return refreshCatalog(queryClient);
    },
  });
}

export const useUpdateCourse = (courseId: string) =>
  useCourseMutation(courseId, (input: Partial<CourseInfoInput>) =>
    catalogApi.updateCourse(courseId, input),
  );

/** Every group, to give a course to (master admins). */
export function useCatalogGroups() {
  return useQuery({queryKey: catalogKeys.groups(), queryFn: () => catalogApi.listGroups()});
}

export const useSetCourseGroups = (courseId: string) =>
  useCourseMutation(courseId, (groupIds: string[]) =>
    catalogApi.setCourseGroups(courseId, groupIds),
  );

export const useUploadCourseThumbnail = (courseId: string) =>
  useCourseMutation(courseId, (image: File) => catalogApi.uploadThumbnail(courseId, image));

export const useDeleteCourseThumbnail = (courseId: string) =>
  useCourseMutation(courseId, () => catalogApi.deleteThumbnail(courseId));

export const useSetCoursePublished = (courseId: string) =>
  useCourseMutation(courseId, (isPublished: boolean) =>
    isPublished ? catalogApi.publish(courseId) : catalogApi.unpublish(courseId),
  );

export function useDeleteCourse() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (courseId: string) => catalogApi.deleteCourse(courseId),
    // Its own page would 404 on refetch: drop it, refresh the rest.
    onSuccess: (_, courseId) => {
      queryClient.removeQueries({queryKey: catalogKeys.course(courseId)});
      return refreshCatalog(queryClient);
    },
  });
}

/**
 * New order of modules and lessons, shown at once; rolled back if the server refuses it
 * (e.g. 409 `structure_outdated`).
 */
export function useSetCourseStructure(courseId: string) {
  const queryClient = useQueryClient();
  const key = catalogKeys.course(courseId);
  return useMutation({
    mutationFn: (modules: CatalogModule[]) =>
      catalogApi.setStructure(courseId, toStructure(modules)),
    onMutate: async modules => {
      await queryClient.cancelQueries({queryKey: key});
      const previous = queryClient.getQueryData<CatalogCourse>(key);
      if (previous) queryClient.setQueryData<CatalogCourse>(key, {...previous, modules});
      return {previous};
    },
    onError: (_error, _modules, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous);
    },
    onSuccess: course => queryClient.setQueryData(key, course),
    onSettled: () => refreshCatalog(queryClient),
  });
}

export const useAddModule = (courseId: string) =>
  useCourseMutation(courseId, (title: string) => catalogApi.addModule(courseId, title));

export const useRenameModule = (courseId: string) =>
  useCourseMutation(courseId, ({moduleId, title}: {moduleId: string; title: string}) =>
    catalogApi.renameModule(moduleId, title),
  );

export const useDeleteModule = (courseId: string) =>
  useCourseMutation(courseId, (moduleId: string) => catalogApi.deleteModule(moduleId));

export const useAddLesson = (courseId: string) =>
  useCourseMutation(courseId, ({moduleId, input}: {moduleId: string; input: NewLessonInput}) =>
    catalogApi.addLesson(moduleId, input),
  );

export const useUpdateLesson = (courseId: string) =>
  useCourseMutation(courseId, ({lessonId, patch}: {lessonId: string; patch: LessonPatch}) =>
    catalogApi.updateLesson(lessonId, patch),
  );

export const useDeleteLesson = (courseId: string) =>
  useCourseMutation(courseId, (lessonId: string) => catalogApi.deleteLesson(lessonId));

export const useRetryVideo = (courseId: string) =>
  useCourseMutation(courseId, (videoId: string) => catalogApi.retryVideo(videoId));

/** Upload a video or SCORM package; resolves with the new upload's id. */
export function useUploadContent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({kind, file, ...options}: UploadOptions & {kind: UploadKind; file: File}) =>
      kind === 'video'
        ? (await catalogApi.uploadVideo(file, options)).id
        : (await catalogApi.uploadScormPackage(file, options)).id,
    // The library lists it from now on.
    onSuccess: () => refreshCatalog(queryClient),
  });
}

/* Resource library ------------------------------------------------------------ */

export function useResources(params: ResourceListParams) {
  return useQuery({
    queryKey: catalogKeys.resources(params),
    queryFn: () => resourcesApi.list(params),
    placeholderData: keepPreviousData,
    refetchInterval: query =>
      query.state.data && hasPendingResources(query.state.data.results) ? PENDING_POLL_MS : false,
  });
}

export function useDeleteResource() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: resourcesApi.remove,
    onSuccess: () => refreshCatalog(queryClient),
  });
}

/** Encode a failed video again (from the library: refreshes every catalog view). */
export function useRetryResource() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (videoId: string) => catalogApi.retryVideo(videoId),
    onSuccess: () => refreshCatalog(queryClient),
  });
}

/** Signed URLs expire: fetched when the preview opens, never reused for long. */
const PREVIEW_STALE_MS = 5 * 60 * 1000;

export function useVideoPreview(videoId: string | null) {
  return useQuery({
    queryKey: catalogKeys.videoPreview(videoId ?? ''),
    queryFn: () => resourcesApi.videoPreview(videoId as string),
    enabled: videoId !== null,
    staleTime: PREVIEW_STALE_MS,
    gcTime: PREVIEW_STALE_MS,
  });
}

/** A course that can go into a learning path. */
export type PathCourseOption = PathCourse;

/**
 * Courses the user may add to a learning path: every course for master admins, else the courses
 * given to their own group (a course admin has one).
 */
export function usePathCourseOptions() {
  const {user} = useAuth();
  const {can} = usePermissions();
  const isMaster = can('catalog.manage');
  const groupId = user?.courseAdminGroup?.id;
  return useQuery({
    queryKey: catalogKeys.pathOptions(isMaster ? 'all' : (groupId ?? 'none')),
    enabled: isMaster || Boolean(groupId),
    queryFn: async (): Promise<PathCourseOption[]> => {
      if (isMaster) {
        const page = await catalogApi.listCourses({pageSize: MAX_PAGE_SIZE});
        return page.results.map(({id, title, thumbnail_url, status}) => ({
          id,
          title,
          thumbnail_url,
          status,
        }));
      }
      const page = await groupsApi.listGroupCourses(groupId ?? '', {pageSize: MAX_PAGE_SIZE});
      return page.results.map(({id, title, thumbnail_url, published_at}) => ({
        id,
        title,
        thumbnail_url,
        status: published_at ? 'published' : 'draft',
      }));
    },
  });
}

/* Learning paths ------------------------------------------------------------ */

export function useLearningPaths(params: LearningPathListParams) {
  return useQuery({
    queryKey: catalogKeys.paths(params),
    queryFn: () => learningPathsApi.list(params),
    placeholderData: keepPreviousData,
  });
}

export function useLearningPath(pathId: string) {
  return useQuery({
    queryKey: catalogKeys.path(pathId),
    queryFn: () => learningPathsApi.get(pathId),
  });
}

function usePathMutation<Variables>(
  pathId: string,
  mutationFn: (variables: Variables) => Promise<CatalogLearningPath | void>,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: path => {
      if (path) queryClient.setQueryData(catalogKeys.path(pathId), path);
      return refreshCatalog(queryClient);
    },
  });
}

export function useCreateLearningPath() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: LearningPathInfoInput) => learningPathsApi.create(input),
    onSuccess: path => {
      queryClient.setQueryData(catalogKeys.path(path.id), path);
      return refreshCatalog(queryClient);
    },
  });
}

export const useUpdateLearningPath = (pathId: string) =>
  usePathMutation(pathId, (input: Partial<LearningPathInfoInput>) =>
    learningPathsApi.update(pathId, input),
  );

export const useUploadPathCover = (pathId: string) =>
  usePathMutation(pathId, (image: File) => learningPathsApi.uploadCover(pathId, image));

export const useDeletePathCover = (pathId: string) =>
  usePathMutation(pathId, () => learningPathsApi.deleteCover(pathId));

export function useDeleteLearningPath() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (pathId: string) => learningPathsApi.remove(pathId),
    onSuccess: (_, pathId) => {
      queryClient.removeQueries({queryKey: catalogKeys.path(pathId)});
      return refreshCatalog(queryClient);
    },
  });
}

/** The path's courses in their new order, shown at once and rolled back on error. */
export function useSetPathCourses(pathId: string) {
  const queryClient = useQueryClient();
  const key = catalogKeys.path(pathId);
  return useMutation({
    mutationFn: (courses: CatalogLearningPath['courses']) =>
      learningPathsApi.setCourses(
        pathId,
        courses.map(course => course.id),
      ),
    onMutate: async courses => {
      await queryClient.cancelQueries({queryKey: key});
      const previous = queryClient.getQueryData<CatalogLearningPath>(key);
      if (previous) queryClient.setQueryData<CatalogLearningPath>(key, {...previous, courses});
      return {previous};
    },
    onError: (_error, _courses, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous);
    },
    onSuccess: path => queryClient.setQueryData(key, path),
    onSettled: () => refreshCatalog(queryClient),
  });
}
