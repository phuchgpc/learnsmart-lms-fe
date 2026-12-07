/**
 * Backend endpoints, per docs/LMS-frontend-integration.md (2026-11-25).
 * `api` paths are relative to `env.apiBaseUrl` ({HOST}/api/v1); `oauth` paths to
 * `env.oauthBaseUrl` ({HOST}/o). Builders take ids as-is (UUIDs) so the mock layer can
 * pass route patterns like ':groupId'.
 */
type Id = string;

export const oauthEndpoints = {
  token: '/token/',
  revoke: '/revoke_token/',
} as const;

export const endpoints = {
  me: '/me/',
  mePassword: '/me/password/',
  /** Proposed (mock only): upload the user's own avatar (multipart `image`). */
  meAvatar: '/me/avatar/',
  /** Proposed (mock only): the admins of the learner's groups, for the support page. */
  meContacts: '/me/contacts/',

  passwordReset: {
    request: '/auth/password-reset/',
    validate: '/auth/password-reset/validate/',
    confirm: '/auth/password-reset/confirm/',
  },
  invitation: {
    validate: '/auth/invitation/validate/',
    accept: '/auth/invitation/accept/',
  },

  // Learner
  courses: '/courses/',
  course: (courseId: Id) => `/courses/${courseId}/`,
  learningPaths: '/learning-paths/',

  // Learner — lesson content, video progress, SCORM, survey (doc §7.4–7.8)
  lesson: (lessonId: Id) => `/lessons/${lessonId}/`,
  lessonProgress: (lessonId: Id) => `/lessons/${lessonId}/progress/`,
  scormLaunch: (lessonId: Id) => `/lessons/${lessonId}/scorm/launch/`,
  scormCommit: (lessonId: Id) => `/lessons/${lessonId}/scorm/commit/`,
  scormTerminate: (lessonId: Id) => `/lessons/${lessonId}/scorm/terminate/`,
  lessonSurvey: (lessonId: Id) => `/lessons/${lessonId}/survey/`,
  // Learner — certificates
  certificates: '/me/certificates/',
  certificateDownload: (certificateId: Id) => `/me/certificates/${certificateId}/download/`,

  // Group admin — groups, topics, assigned courses, library
  groups: '/groups/',
  group: (groupId: Id) => `/groups/${groupId}/`,
  groupCover: (groupId: Id) => `/groups/${groupId}/cover/`,
  groupTopics: (groupId: Id) => `/groups/${groupId}/topics/`,
  groupTopic: (groupId: Id, topicId: Id) => `/groups/${groupId}/topics/${topicId}/`,
  groupCourses: (groupId: Id) => `/groups/${groupId}/courses/`,
  groupCourse: (groupId: Id, courseId: Id) => `/groups/${groupId}/courses/${courseId}/`,
  groupCourseSettings: (groupId: Id, courseId: Id) =>
    `/groups/${groupId}/courses/${courseId}/settings/`,
  // Proposed (mock only): each group's own learning paths — group admin and course staff.
  groupLearningPaths: (groupId: Id) => `/groups/${groupId}/learning-paths/`,
  groupLearningPath: (groupId: Id, pathId: Id) => `/groups/${groupId}/learning-paths/${pathId}/`,
  groupLearningPathCourses: (groupId: Id, pathId: Id) =>
    `/groups/${groupId}/learning-paths/${pathId}/courses/`,
  groupLearningPathCover: (groupId: Id, pathId: Id) =>
    `/groups/${groupId}/learning-paths/${pathId}/cover/`,
  groupCertificates: (groupId: Id) => `/groups/${groupId}/certificates/`,
  groupCertificateDownload: (groupId: Id, certificateId: Id) =>
    `/groups/${groupId}/certificates/${certificateId}/download/`,
  library: (groupId: Id) => `/groups/${groupId}/library/`,
  libraryUploadUrl: (groupId: Id) => `/groups/${groupId}/library/upload-url/`,
  libraryFile: (groupId: Id, fileId: Id) => `/groups/${groupId}/library/${fileId}/`,
  libraryConfirm: (groupId: Id, fileId: Id) => `/groups/${groupId}/library/${fileId}/confirm/`,
  libraryDownload: (groupId: Id, fileId: Id) => `/groups/${groupId}/library/${fileId}/download/`,

  // Group admin — learners of a group (always scoped by `group`)
  learners: '/learners/',
  learner: (userId: Id) => `/learners/${userId}/`,
  learnerStaff: (userId: Id) => `/learners/${userId}/staff/`,
  learnerBlock: (userId: Id) => `/learners/${userId}/block/`,
  learnerUnblock: (userId: Id) => `/learners/${userId}/unblock/`,
  learnerResendInvitation: (userId: Id) => `/learners/${userId}/resend-invitation/`,
  learnersImport: '/learners/import/',
  learnersImportTemplate: '/learners/import-template/',

  // Group admin / course staff — course reports (shipped); dashboard and learner progress are
  // not in the backend yet (mock only).
  dashboard: '/dashboard/',
  groupCourseReport: (groupId: Id, courseId: Id) =>
    `/groups/${groupId}/courses/${courseId}/report/`,
  groupCourseLearners: (groupId: Id, courseId: Id) =>
    `/groups/${groupId}/courses/${courseId}/learners/`,
  learnerProgress: (userId: Id) => `/learners/${userId}/progress/`,

  // Group admin — survey results (doc §8.6); the survey is addressed by its own id.
  groupSurveys: (groupId: Id) => `/groups/${groupId}/surveys/`,
  groupSurvey: (groupId: Id, surveyId: Id) => `/groups/${groupId}/surveys/${surveyId}/`,
  groupSurveyAnswers: (groupId: Id, surveyId: Id, questionId: Id) =>
    `/groups/${groupId}/surveys/${surveyId}/questions/${questionId}/answers/`,

  // Master admin — staff and module permissions (proposed, docs/staff-api-de-xuat.md)
  staff: '/staff/',
  staffScopeOptions: '/staff/scope-options/',
  staffMember: (userId: Id) => `/staff/${userId}/`,
  staffPermissions: (userId: Id) => `/staff/${userId}/permissions/`,
  staffLock: (userId: Id) => `/staff/${userId}/lock/`,
  staffUnlock: (userId: Id) => `/staff/${userId}/unlock/`,
  staffResendInvitation: (userId: Id) => `/staff/${userId}/resend-invitation/`,

  // Course admins and master admin — catalog (proposed, docs/catalog-api-de-xuat.md)
  catalogCourses: '/catalog/courses/',
  catalogCourse: (courseId: Id) => `/catalog/courses/${courseId}/`,
  catalogCourseThumbnail: (courseId: Id) => `/catalog/courses/${courseId}/thumbnail/`,
  catalogCoursePublish: (courseId: Id) => `/catalog/courses/${courseId}/publish/`,
  catalogCourseGroups: (courseId: Id) => `/catalog/courses/${courseId}/groups/`,
  catalogGroups: '/catalog/groups/',
  catalogCourseUnpublish: (courseId: Id) => `/catalog/courses/${courseId}/unpublish/`,
  catalogCourseStructure: (courseId: Id) => `/catalog/courses/${courseId}/structure/`,
  catalogCourseModules: (courseId: Id) => `/catalog/courses/${courseId}/modules/`,
  catalogModule: (moduleId: Id) => `/catalog/modules/${moduleId}/`,
  catalogModuleLessons: (moduleId: Id) => `/catalog/modules/${moduleId}/lessons/`,
  catalogLesson: (lessonId: Id) => `/catalog/lessons/${lessonId}/`,
  catalogResources: '/catalog/resources/',
  // Master admin — certificate template per course (proposed, docs/catalog-api-de-xuat.md §7)
  catalogCertificateTemplates: '/catalog/certificate-templates/',
  catalogCertificateTemplate: (courseId: Id) =>
    `/catalog/courses/${courseId}/certificate-template/`,
  catalogCertificateTemplatePreview: (courseId: Id) =>
    `/catalog/courses/${courseId}/certificate-template/preview/`,
  // Uploads: presigned multipart straight to R2 (SAD 5.4)
  videos: '/videos/',
  video: (videoId: Id) => `/videos/${videoId}/`,
  videoComplete: (videoId: Id) => `/videos/${videoId}/complete/`,
  videoAbort: (videoId: Id) => `/videos/${videoId}/abort/`,
  videoRetry: (videoId: Id) => `/videos/${videoId}/retry/`,
  videoPreview: (videoId: Id) => `/videos/${videoId}/preview/`,
  scormPackages: '/scorm/packages/',
  scormPackage: (packageId: Id) => `/scorm/packages/${packageId}/`,
  scormPackageComplete: (packageId: Id) => `/scorm/packages/${packageId}/complete/`,
  scormPackageAbort: (packageId: Id) => `/scorm/packages/${packageId}/abort/`,
} as const;
