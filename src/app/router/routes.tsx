import type {ComponentType} from 'react';
import {redirect, type RouteObject} from 'react-router';
import {features} from '@/config/features';
import {content} from '@/content/vi';
import {LoadingState} from '@/shared/components/LoadingState';
import NotFoundPage from '../pages/NotFoundPage';
import {AppRoot} from './AppRoot';
import {RequireAuth, RequireGuest} from './guards';
import {patterns, paths} from './paths';
import {RouteErrorBoundary} from './RouteErrorBoundary';
import type {RouteHandle} from './routeHandle';

/** Code-split page: the module's default export becomes the route Component. */
function page(load: () => Promise<{default: ComponentType}>): Pick<RouteObject, 'lazy'> {
  return {lazy: async () => ({Component: (await load()).default})};
}

/** Code-split layout (named export), so learners never download admin navigation. */
function layout<M>(
  load: () => Promise<M>,
  pick: (module: M) => ComponentType,
): Pick<RouteObject, 'lazy'> {
  return {lazy: async () => ({Component: pick(await load())})};
}

function handle(value: RouteHandle): RouteHandle {
  return value;
}

const {
  auth,
  learner,
  profile,
  support,
  admin,
  catalog,
  certificates,
  reports,
  staff,
  surveys,
  errors,
} = content;

/** Session-restore spinner inside the auth layout's form column. */
const AUTH_LOADING = <LoadingState />;

/**
 * Route tree as data. `handle.title` names the page (document title + announcement);
 * `handle.requires` is enforced by RequireAuth for the route and all its children.
 */
export const routes: RouteObject[] = [
  {
    element: <AppRoot />,
    errorElement: <RouteErrorBoundary />,
    HydrateFallback: () => <LoadingState isFullPage />,
    children: [
      // Auth screens share one split layout; each group sets its own access rule.
      {
        ...layout(
          () => import('@/shared/layouts/AuthLayout'),
          m => m.AuthLayout,
        ),
        children: [
          {
            element: <RequireGuest fallback={AUTH_LOADING} />,
            children: [
              {
                path: patterns.login,
                handle: handle({title: auth.login.pageTitle}),
                ...page(() => import('@/features/auth/pages/LoginPage')),
              },
            ],
          },
          // Public (integration doc §9): reachable signed in or out, links come from emails.
          {
            path: patterns.forgotPassword,
            handle: handle({title: auth.forgotPassword.pageTitle}),
            ...page(() => import('@/features/auth/pages/ForgotPasswordPage')),
          },
          {
            path: patterns.resetPassword,
            handle: handle({title: auth.resetPassword.pageTitle}),
            ...page(() => import('@/features/auth/pages/ResetPasswordPage')),
          },
          {
            path: patterns.setPassword,
            handle: handle({title: auth.setPassword.pageTitle}),
            ...page(() => import('@/features/auth/pages/SetPasswordPage')),
          },
        ],
      },
      {
        element: <RequireAuth />,
        children: [
          {
            ...layout(
              () => import('@/shared/layouts/LearnerLayout'),
              m => m.LearnerLayout,
            ),
            handle: handle({requires: 'learn'}),
            children: [
              {
                index: true,
                handle: handle({title: learner.dashboard.pageTitle}),
                ...page(() => import('@/features/learner/pages/LearnerDashboardPage')),
              },
              {
                path: patterns.learningPath,
                handle: handle({title: learner.path.pageTitle}),
                ...page(() => import('@/features/learner/pages/LearningPathPage')),
              },
              {
                path: patterns.course,
                handle: handle({title: learner.course.pageTitle}),
                ...page(() => import('@/features/learner/pages/CourseDetailPage')),
              },
              {
                path: patterns.lesson,
                handle: handle({
                  title: learner.lesson.pageTitle,
                  back: ({courseId = ''}) => paths.course(courseId),
                }),
                ...page(() => import('@/features/learner/pages/LessonPage')),
              },
              {
                path: patterns.profile,
                handle: handle({title: profile.pageTitle}),
                ...page(() => import('@/features/profile/pages/ProfilePage')),
              },
              {
                path: patterns.support,
                handle: handle({title: support.pageTitle}),
                ...page(() => import('@/features/support/pages/SupportPage')),
              },
              {
                // Certificates moved into the profile (old links and bookmarks land there).
                path: patterns.certificates,
                loader: () => redirect(patterns.profile),
              },
              {
                path: patterns.changePassword,
                handle: handle({title: auth.changePassword.pageTitle}),
                ...page(() => import('@/features/auth/pages/ChangePasswordPage')),
              },
            ],
          },
          {
            path: patterns.admin.root,
            ...layout(
              () => import('@/shared/layouts/AdminLayout'),
              m => m.AdminLayout,
            ),
            handle: handle({requires: 'admin.access'}),
            children: [
              {
                index: true,
                handle: handle({title: reports.dashboard.pageTitle, requires: 'dashboard.view'}),
                // No dashboard API yet: group admins land on their groups instead.
                ...(features.dashboard
                  ? page(() => import('@/features/admin-dashboard/pages/AdminDashboardPage'))
                  : {loader: () => redirect(patterns.admin.groups)}),
              },
              {
                path: patterns.admin.groups,
                handle: handle({title: admin.groups.pageTitle, requires: 'groups.manage'}),
                ...page(() => import('@/features/admin-groups/pages/GroupsPage')),
              },
              {
                // One group: header + tabs; children read the group from the outlet context.
                path: patterns.admin.group,
                handle: handle({requires: 'groups.access'}),
                ...page(() => import('@/features/admin-groups/pages/GroupLayout')),
                children: [
                  {
                    index: true,
                    handle: handle({title: admin.group.overview.pageTitle}),
                    ...page(() => import('@/features/admin-groups/pages/GroupOverviewPage')),
                  },
                  {
                    path: patterns.admin.groupLearners,
                    handle: handle({title: admin.learners.pageTitle, requires: 'users.manage'}),
                    ...page(() => import('@/features/admin-users/pages/GroupLearnersPage')),
                  },
                  {
                    path: patterns.admin.groupLearner,
                    handle: handle({
                      title: reports.learnerProgress.pageTitle,
                      requires: 'dashboard.view',
                    }),
                    ...page(() => import('@/features/admin-dashboard/pages/LearnerProgressPage')),
                  },
                  {
                    path: patterns.admin.groupCourses,
                    handle: handle({title: admin.courses.pageTitle, requires: 'courses.view'}),
                    ...page(() => import('@/features/admin-groups/pages/GroupCoursesPage')),
                  },
                  {
                    path: patterns.admin.groupCourseReport,
                    handle: handle({
                      title: reports.courseReport.pageTitle,
                      requires: 'dashboard.view',
                    }),
                    ...page(() => import('@/features/admin-dashboard/pages/CourseReportPage')),
                  },
                  {
                    path: patterns.admin.groupSurveys,
                    handle: handle({
                      title: surveys.pageTitle,
                      requires: 'surveys.view',
                    }),
                    ...page(() => import('@/features/admin-surveys/pages/GroupSurveysPage')),
                  },
                  {
                    path: patterns.admin.groupSurvey,
                    handle: handle({
                      title: surveys.results.pageTitle,
                      requires: 'surveys.view',
                    }),
                    ...page(() => import('@/features/admin-surveys/pages/GroupSurveyResultsPage')),
                  },
                  {
                    path: patterns.admin.groupLibrary,
                    handle: handle({title: admin.library.pageTitle, requires: 'library.view'}),
                    ...page(() => import('@/features/admin-library/pages/GroupLibraryPage')),
                  },
                ],
              },
              {
                path: patterns.admin.learningPaths,
                handle: handle({title: catalog.paths.pageTitle, requires: 'paths.manage'}),
                ...page(() => import('@/features/admin-catalog/pages/LearningPathsPage')),
              },
              {
                path: patterns.admin.learningPath,
                handle: handle({title: catalog.paths.pageTitle, requires: 'paths.manage'}),
                ...page(() => import('@/features/admin-catalog/pages/LearningPathPage')),
              },
              {
                path: patterns.admin.courses,
                handle: handle({title: catalog.courses.pageTitle, requires: 'catalog.manage'}),
                ...page(() => import('@/features/admin-catalog/pages/CoursesPage')),
              },
              {
                path: patterns.admin.course,
                handle: handle({title: catalog.editor.pageTitle, requires: 'catalog.manage'}),
                ...page(() => import('@/features/admin-catalog/pages/CourseEditorPage')),
              },
              {
                path: patterns.admin.courseSurvey,
                handle: handle({title: catalog.survey.pageTitle, requires: 'catalog.manage'}),
                ...page(() => import('@/features/admin-catalog/pages/SurveyEditorPage')),
              },
              {
                path: patterns.admin.resources,
                handle: handle({title: catalog.resources.pageTitle, requires: 'content.upload'}),
                ...page(() => import('@/features/admin-catalog/pages/ResourceLibraryPage')),
              },
              {
                path: patterns.admin.certificates,
                handle: handle({title: certificates.pageTitle, requires: 'certificates.manage'}),
                ...page(
                  () => import('@/features/admin-certificates/pages/CertificateTemplatesPage'),
                ),
              },
              {
                path: patterns.admin.certificateTemplate,
                handle: handle({
                  title: certificates.editor.pageTitle,
                  requires: 'certificates.manage',
                }),
                ...page(
                  () => import('@/features/admin-certificates/pages/CertificateTemplatePage'),
                ),
              },
              {
                path: patterns.admin.staff,
                handle: handle({title: staff.pageTitle, requires: 'staff.manage'}),
                ...page(() => import('@/features/admin-staff/pages/StaffPage')),
              },
              {
                path: patterns.admin.staffMember,
                handle: handle({title: staff.detail.pageTitle, requires: 'staff.manage'}),
                ...page(() => import('@/features/admin-staff/pages/StaffMemberPage')),
              },
              {
                path: patterns.admin.changePassword,
                handle: handle({title: auth.changePassword.pageTitle}),
                ...page(() => import('@/features/auth/pages/ChangePasswordPage')),
              },
            ],
          },
          {
            path: '*',
            handle: handle({title: errors.notFound.title}),
            element: <NotFoundPage />,
          },
        ],
      },
    ],
  },
];
