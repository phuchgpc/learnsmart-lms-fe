import {HttpResponse, http} from 'msw';
import type {
  CourseLearner,
  CourseReport,
  CourseStats,
  Dashboard,
  LearnerCourse,
  LearnerProgress,
  LessonStats,
  SurveyStats,
} from '@/features/admin-dashboard/model/types';
import type {LearnerStatus} from '@/features/admin-users/model/types';
import type {
  SurveyListItem,
  SurveyQuestionResult,
  SurveySummary,
  SurveyTextAnswer,
} from '@/features/admin-surveys/model/types';
import type {SurveyQuestion} from '@/features/learner/model/types';
import {endpoints} from '@/lib/api/endpoints';
import {LEARNING_STATUSES, type LearningStatus} from '@/shared/model/learningStatus';
import type {
  CourseRecord,
  GroupRecord,
  LessonRecord,
  SurveyResponseRecord,
  UserRecord,
} from '../data/records';
import {db, findUser, membership} from '../db';
import {resolveGroup} from '../lib/groupAccess';
import {
  apiError,
  apiPath,
  matches,
  paginate,
  permissionDenied,
  queryParams,
  validationError,
} from '../lib/http';
import {certificateOf, courseProgressOf, lessonStatusOf} from '../lib/learning';
import {
  addCounts,
  administeredGroups,
  assignedCourses,
  average,
  countStatuses,
  courseProgressFields,
  EMPTY_COUNTS,
  findGroupSurvey,
  groupRef,
  lessonsOf,
  reportLearners,
  surveyResponsesOf,
} from '../lib/reporting';
import {withUser} from '../lib/session';
import {toLearner} from './learners';

/**
 * Phase 3 (proposed API, docs/phase3-api-de-xuat.md §3): dashboard and reports for group
 * admins. Every number covers the group's current learners (not blocked, not the admin).
 */

/** Byte order mark: Excel then reads the CSV as UTF-8 (Vietnamese). */
const STATUS_RANK: Record<LearnerStatus, number> = {active: 0, pending: 1, blocked: 2};

const courseNotAssigned = () =>
  apiError(404, 'group_course_not_found', 'Khoá học chưa được gán cho lớp.');
const surveyNotFound = () => apiError(404, 'survey_not_found', 'Không tìm thấy khảo sát.');

/** Each member counted once, with their best status across the groups. */
function learnerCounts(groups: GroupRecord[]): Dashboard['learners'] {
  const best = new Map<string, LearnerStatus>();
  for (const group of groups) {
    for (const member of db.memberships) {
      if (member.group_id !== group.id || member.user_id === group.admin_id) continue;
      const status = toLearner(group, member)?.status;
      const previous = best.get(member.user_id);
      if (status && (!previous || STATUS_RANK[status] < STATUS_RANK[previous])) {
        best.set(member.user_id, status);
      }
    }
  }
  const statuses = [...best.values()];
  return {
    active: statuses.filter(s => s === 'active').length,
    pending: statuses.filter(s => s === 'pending').length,
    blocked: statuses.filter(s => s === 'blocked').length,
  };
}

function buildDashboard(groups: GroupRecord[]): Dashboard {
  const courses: CourseStats[] = [];
  const surveys: SurveyStats[] = [];
  const certificates = new Set<string>();
  const responses = new Set<string>();

  for (const group of groups) {
    const learners = reportLearners(group);
    for (const course of assignedCourses(group)) {
      const rows = learners.map(learner => courseProgressOf(learner.id, course));
      courses.push({
        group: groupRef(group),
        course: {id: course.id, title: course.title, thumbnail_url: course.thumbnail_url},
        progress: countStatuses(rows.map(row => row.status)),
        average_percent: average(rows.map(row => row.percent)),
      });
      learners.forEach(learner => {
        if (certificateOf(learner.id, course.id)) certificates.add(`${learner.id}:${course.id}`);
      });
      for (const lesson of lessonsOf(course)) {
        if (!lesson.survey) continue;
        const submitted = surveyResponsesOf(lesson.id, learners);
        submitted.forEach(response => responses.add(`${response.user_id}:${lesson.id}`));
        surveys.push({
          group: groupRef(group),
          course: {id: course.id, title: course.title},
          lesson: {id: lesson.id, title: lesson.title},
          learners: learners.length,
          responses: submitted.length,
        });
      }
    }
  }

  return {
    groups: groups.map(groupRef),
    learners: learnerCounts(groups),
    seats: {
      limit: groups.reduce((sum, group) => sum + group.seat_limit, 0),
      used: groups.reduce(
        (sum, group) =>
          sum +
          db.memberships.filter(m => m.group_id === group.id && m.user_id !== group.admin_id)
            .length,
        0,
      ),
    },
    progress: courses.reduce((sum, row) => addCounts(sum, row.progress), EMPTY_COUNTS),
    certificates: certificates.size,
    survey_responses: responses.size,
    courses,
    surveys,
  };
}

function questionResult(
  question: SurveyQuestion,
  order: number,
  responses: SurveyResponseRecord[],
): SurveyQuestionResult {
  const answers = responses
    .map(response => response.answers.find(answer => answer.question_id === question.id))
    .filter(answer => answer !== undefined);
  const hasText = (answer: {text: string | null}) => Boolean(answer.text);
  return {
    id: question.id,
    text: question.prompt,
    kind: question.kind === 'multiple' ? 'multi' : question.kind,
    is_required: question.is_required,
    order,
    answered:
      question.kind === 'text'
        ? answers.filter(hasText).length
        : answers.filter(answer => answer.option_ids.length > 0).length,
    choices:
      question.kind === 'text'
        ? []
        : question.options.map(option => {
            const count = answers.filter(answer => answer.option_ids.includes(option.id)).length;
            return {
              id: option.id,
              text: option.label,
              count,
              percent: responses.length ? Math.round((count / responses.length) * 100) : 0,
            };
          }),
  };
}

function surveyListItem(
  course: CourseRecord,
  module: {id: string; title: string},
  lesson: LessonRecord,
  learners: UserRecord[],
): SurveyListItem {
  return {
    id: lesson.id,
    title: lesson.title,
    lesson: {id: lesson.id, title: lesson.title},
    module: {id: module.id, title: module.title},
    course: {id: course.id, title: course.title},
    respondents: surveyResponsesOf(lesson.id, learners).length,
    members: learners.length,
  };
}

const learnerRef = (user: UserRecord) => ({
  id: user.id,
  full_name: user.full_name,
  email: user.email,
  employee_code: user.employee_code ?? null,
});

/* Handlers ------------------------------------------------------------------------ */

export const reportHandlers = [
  http.get(
    apiPath(endpoints.dashboard),
    withUser(({request, user}) => {
      const groupId = queryParams(request).get('group');
      if (groupId) {
        const {group, error} = resolveGroup(groupId, user, 'admin');
        return error ?? HttpResponse.json(buildDashboard([group]));
      }
      const groups = administeredGroups(user);
      if (groups.length === 0) return permissionDenied('Chỉ group admin mới được thực hiện.');
      return HttpResponse.json(buildDashboard(groups));
    }),
  ),

  http.get(
    apiPath(endpoints.groupCourseReport(':groupId', ':courseId')),
    withUser<{groupId: string; courseId: string}>(({params, user}) => {
      const {group, error} = resolveGroup(params.groupId, user, 'admin');
      if (error) return error;
      const course = assignedCourses(group).find(candidate => candidate.id === params.courseId);
      if (!course) return courseNotAssigned();

      const learners = reportLearners(group);
      const rows = learners.map(learner => courseProgressOf(learner.id, course));
      const countLessons = (lessonId: string, status: LearningStatus) =>
        learners.filter(learner => lessonStatusOf(learner.id, lessonId) === status).length;
      const report: CourseReport = {
        course: {
          id: course.id,
          title: course.title,
          description: course.description,
          thumbnail_url: course.thumbnail_url,
        },
        progress: countStatuses(rows.map(row => row.status)),
        average_percent: average(rows.map(row => row.percent)),
        certificates: learners.filter(learner => certificateOf(learner.id, course.id)).length,
        lessons: course.modules.flatMap(module =>
          module.lessons.map((lesson): LessonStats => ({
            id: lesson.id,
            title: lesson.title,
            kind: lesson.kind,
            module_title: module.title,
            completed: countLessons(lesson.id, 'completed'),
            in_progress: countLessons(lesson.id, 'in_progress'),
            responses: lesson.survey ? surveyResponsesOf(lesson.id, learners).length : null,
          })),
        ),
      };
      return HttpResponse.json(report);
    }),
  ),

  http.get(
    apiPath(endpoints.groupCourseLearners(':groupId', ':courseId')),
    withUser<{groupId: string; courseId: string}>(({params, request, user}) => {
      const {group, error} = resolveGroup(params.groupId, user, 'admin');
      if (error) return error;
      const course = assignedCourses(group).find(candidate => candidate.id === params.courseId);
      if (!course) return courseNotAssigned();

      const query = queryParams(request);
      const status = query.get('status');
      if (status && !LEARNING_STATUSES.includes(status as LearningStatus)) {
        return validationError({status: ['Lựa chọn không hợp lệ.']});
      }
      const rows = reportLearners(group)
        .filter(learner =>
          matches(
            query.get('search'),
            learner.full_name,
            learner.email,
            learner.employee_code ?? '',
          ),
        )
        .sort((a, b) => a.full_name.localeCompare(b.full_name, 'vi'))
        .map((learner): CourseLearner => ({
          learner: learnerRef(learner),
          ...courseProgressFields(learner.id, course),
        }))
        .filter(row => !status || row.status === status);
      return paginate(request, rows);
    }),
  ),

  http.get(
    apiPath(endpoints.learnerProgress(':userId')),
    withUser<{userId: string}>(({params, request, user}) => {
      const {group, error} = resolveGroup(queryParams(request).get('group'), user, 'admin');
      if (error) return error;
      const member = membership(group.id, params.userId);
      const learner = member && toLearner(group, member);
      if (!learner) return apiError(404, 'learner_not_found', 'Không tìm thấy học viên.');

      const courses = assignedCourses(group).map((course): LearnerCourse => ({
        id: course.id,
        title: course.title,
        thumbnail_url: course.thumbnail_url,
        ...courseProgressFields(learner.id, course),
      }));
      const byId = new Map(courses.map(course => [course.id, course]));
      const learningPaths = db.learningPaths
        .filter(path => path.group_id === group.id)
        .map(path => ({
          id: path.id,
          title: path.title,
          courses: path.course_ids
            .map(id => byId.get(id))
            .filter((course): course is LearnerCourse => Boolean(course)),
        }))
        .filter(path => path.courses.length > 0);
      const inPaths = new Set(learningPaths.flatMap(path => path.courses.map(c => c.id)));
      const progress: LearnerProgress = {
        learner,
        summary: {
          ...countStatuses(courses.map(course => course.status)),
          certificates: courses.filter(course => course.certificate).length,
        },
        learning_paths: learningPaths,
        other_courses: courses.filter(course => !inPaths.has(course.id)),
      };
      return HttpResponse.json(progress);
    }),
  ),

  // Survey results (doc §8.6). The mock's survey id is its lesson id.
  http.get(
    apiPath(endpoints.groupSurveys(':groupId')),
    withUser<{groupId: string}>(({params, request, user}) => {
      const {group, error} = resolveGroup(params.groupId, user, 'admin');
      if (error) return error;
      const course = queryParams(request).get('course');
      const learners = reportLearners(group);
      const items: SurveyListItem[] = [];
      for (const found of assignedCourses(group)) {
        if (course && found.id !== course) continue;
        for (const module of found.modules) {
          for (const lesson of module.lessons) {
            if (!lesson.survey) continue;
            items.push(surveyListItem(found, module, lesson, learners));
          }
        }
      }
      return paginate(request, items);
    }),
  ),

  http.get(
    apiPath(endpoints.groupSurvey(':groupId', ':surveyId')),
    withUser<{groupId: string; surveyId: string}>(({params, user}) => {
      const {group, error} = resolveGroup(params.groupId, user, 'admin');
      if (error) return error;
      const found = findGroupSurvey(group, params.surveyId);
      if (!found) return surveyNotFound();

      const learners = reportLearners(group);
      const responses = surveyResponsesOf(found.lesson.id, learners);
      const summary: SurveySummary = {
        ...surveyListItem(found.course, found.module, found.lesson, learners),
        questions: found.survey.questions.map((question, index) =>
          questionResult(question, index + 1, responses),
        ),
      };
      return HttpResponse.json(summary);
    }),
  ),

  http.get(
    apiPath(endpoints.groupSurveyAnswers(':groupId', ':surveyId', ':questionId')),
    withUser<{groupId: string; surveyId: string; questionId: string}>(({params, request, user}) => {
      const {group, error} = resolveGroup(params.groupId, user, 'admin');
      if (error) return error;
      const found = findGroupSurvey(group, params.surveyId);
      if (!found) return surveyNotFound();
      const question = found.survey.questions.find(item => item.id === params.questionId);
      if (!question) {
        return apiError(404, 'question_not_found', 'Không tìm thấy câu hỏi.');
      }
      if (question.kind !== 'text') {
        return apiError(400, 'question_not_text', 'Câu hỏi này không phải tự luận.');
      }

      const items = surveyResponsesOf(found.lesson.id, reportLearners(group)).flatMap(
        (response): SurveyTextAnswer[] => {
          const learner = findUser(response.user_id);
          const text = response.answers.find(item => item.question_id === question.id)?.text;
          return learner && text
            ? [{learner: learnerRef(learner), text, submitted_at: response.submitted_at}]
            : [];
        },
      );
      return paginate(request, items);
    }),
  ),
];
