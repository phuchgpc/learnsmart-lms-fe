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
  certificates: '/certificates',
  profile: '/profile',
  support: '/support',
  changePassword: '/account/password',
  admin: {
    root: '/admin',
    groups: '/admin/groups',
    group: '/admin/groups/:groupId',
    groupLearners: '/admin/groups/:groupId/learners',
    groupLearner: '/admin/groups/:groupId/learners/:learnerId',
    groupCourses: '/admin/groups/:groupId/courses',
    groupCourseReport: '/admin/groups/:groupId/courses/:courseId',
    groupCourseSettings: '/admin/groups/:groupId/courses/:courseId/settings',
    groupLearningPaths: '/admin/groups/:groupId/learning-paths',
    groupLearningPath: '/admin/groups/:groupId/learning-paths/:pathId',
    groupCertificates: '/admin/groups/:groupId/certificates',
    groupSurveys: '/admin/groups/:groupId/surveys',
    groupSurvey: '/admin/groups/:groupId/surveys/:surveyId',
    groupLibrary: '/admin/groups/:groupId/library',
    courses: '/admin/courses',
    course: '/admin/courses/:courseId',
    courseSurvey: '/admin/courses/:courseId/surveys/:lessonId',
    resources: '/admin/resources',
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
  /** `groupId` picks the group whose rules apply when the learner is in several. */
  course: (courseId: string, groupId?: string) =>
    `/courses/${enc(courseId)}${groupId ? `?group=${enc(groupId)}` : ''}`,
  lesson: (courseId: string, lessonId: string, groupId?: string) =>
    `/courses/${enc(courseId)}/lessons/${enc(lessonId)}${groupId ? `?group=${enc(groupId)}` : ''}`,
  certificates: patterns.certificates,
  profile: patterns.profile,
  support: patterns.support,
  changePassword: patterns.changePassword,
  admin: {
    root: patterns.admin.root,
    /** Dashboard narrowed to one group (?group=). */
    dashboard: (groupId?: string) =>
      groupId ? `${patterns.admin.root}?group=${enc(groupId)}` : patterns.admin.root,
    groups: patterns.admin.groups,
    group: (groupId: string) => `/admin/groups/${enc(groupId)}`,
    groupLearners: (groupId: string) => `/admin/groups/${enc(groupId)}/learners`,
    groupLearner: (groupId: string, learnerId: string) =>
      `/admin/groups/${enc(groupId)}/learners/${enc(learnerId)}`,
    groupCourses: (groupId: string) => `/admin/groups/${enc(groupId)}/courses`,
    groupCourseReport: (groupId: string, courseId: string) =>
      `/admin/groups/${enc(groupId)}/courses/${enc(courseId)}`,
    groupCourseSettings: (groupId: string, courseId: string) =>
      `/admin/groups/${enc(groupId)}/courses/${enc(courseId)}/settings`,
    groupLearningPaths: (groupId: string) => `/admin/groups/${enc(groupId)}/learning-paths`,
    groupLearningPath: (groupId: string, pathId: string) =>
      `/admin/groups/${enc(groupId)}/learning-paths/${enc(pathId)}`,
    groupCertificates: (groupId: string) => `/admin/groups/${enc(groupId)}/certificates`,
    groupSurveys: (groupId: string) => `/admin/groups/${enc(groupId)}/surveys`,
    groupSurvey: (groupId: string, surveyId: string) =>
      `/admin/groups/${enc(groupId)}/surveys/${enc(surveyId)}`,
    groupLibrary: (groupId: string) => `/admin/groups/${enc(groupId)}/library`,
    courses: patterns.admin.courses,
    course: (courseId: string) => `/admin/courses/${enc(courseId)}`,
    courseSurvey: (courseId: string, lessonId: string) =>
      `/admin/courses/${enc(courseId)}/surveys/${enc(lessonId)}`,
    resources: patterns.admin.resources,
    changePassword: patterns.admin.changePassword,
  },
} as const;
