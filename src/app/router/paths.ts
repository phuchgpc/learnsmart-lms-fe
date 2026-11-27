/**
 * Single source of truth for URLs. Route config uses the patterns; components use the builders.
 */
export const patterns = {
  login: '/login',
  forgotPassword: '/forgot-password',
  /** Fixed by the backend (FRONTEND_RESET_PASSWORD_PATH) — rename only together with it. */
  resetPassword: '/reset-password',
  /** Fixed by the backend (FRONTEND_SET_PASSWORD_PATH) — rename only together with it. */
  setPassword: '/set-password',
  home: '/',
  learningPath: '/learning-paths/:pathId',
  course: '/courses/:courseId',
  lesson: '/courses/:courseId/lessons/:lessonId',
  changePassword: '/account/password',
  admin: {
    root: '/admin',
    users: '/admin/users',
    groups: '/admin/groups',
    group: '/admin/groups/:groupId',
    learningPaths: '/admin/learning-paths',
    courses: '/admin/courses',
    course: '/admin/courses/:courseId',
    library: '/admin/library',
    staff: '/admin/staff',
    changePassword: '/admin/account/password',
  },
} as const;

const enc = encodeURIComponent;

export const paths = {
  login: patterns.login,
  forgotPassword: patterns.forgotPassword,
  resetPassword: patterns.resetPassword,
  setPassword: patterns.setPassword,
  home: patterns.home,
  learningPath: (pathId: string) => `/learning-paths/${enc(pathId)}`,
  course: (courseId: string) => `/courses/${enc(courseId)}`,
  lesson: (courseId: string, lessonId: string) =>
    `/courses/${enc(courseId)}/lessons/${enc(lessonId)}`,
  changePassword: patterns.changePassword,
  admin: {
    root: patterns.admin.root,
    users: patterns.admin.users,
    groups: patterns.admin.groups,
    group: (groupId: string) => `/admin/groups/${enc(groupId)}`,
    learningPaths: patterns.admin.learningPaths,
    courses: patterns.admin.courses,
    course: (courseId: string) => `/admin/courses/${enc(courseId)}`,
    library: patterns.admin.library,
    staff: patterns.admin.staff,
    changePassword: patterns.admin.changePassword,
  },
} as const;
