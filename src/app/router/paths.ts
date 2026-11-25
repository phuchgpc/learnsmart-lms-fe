/**
 * Single source of truth for URLs. Route config uses the patterns; components use the builders.
 */
export const patterns = {
  login: '/login',
  home: '/',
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
  home: patterns.home,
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
