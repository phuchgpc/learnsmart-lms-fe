import type {SurveyAnswer, SurveyQuestion} from '@/features/learner/model/types';
import type {
  CertificateRecord,
  CourseRecord,
  LessonProgressRecord,
  SurveyResponseRecord,
  UserRecord,
} from './records';

/**
 * Learning activity of the seed. The named accounts get hand-picked progress (seed.ts); the
 * generated learners get a deterministic mix of progress, survey answers and certificates,
 * so the admin dashboard and reports have numbers to show.
 */

/** Length of the demo stream every seed video plays (public/mock/media). */
const VIDEO_SECONDS = 21;

/**
 * Lesson progress matching a course percentage: the first lessons done, the next one started
 * (a started video stopped at 8 s). A survey has no "started" state: it is done or untouched.
 */
export function courseProgress(
  course: CourseRecord,
  userId: string,
  percent: number,
  at: string,
): LessonProgressRecord[] {
  const lessons = course.modules.flatMap(m => m.lessons);
  const done = Math.round((percent / 100) * lessons.length);
  const next = lessons[done];
  const touched = percent < 100 && next && next.kind !== 'survey' ? done + 1 : done;
  return lessons.slice(0, touched).map((lesson, index) => {
    const isDone = index < done;
    const isVideo = lesson.kind === 'video';
    const duration = isVideo ? VIDEO_SECONDS : 0;
    const position = isVideo && !isDone ? 8 : 0;
    return {
      user_id: userId,
      lesson_id: lesson.id,
      status: isDone ? 'completed' : 'in_progress',
      percent: isDone ? 100 : Math.round((position / (duration || 1)) * 100),
      position_seconds: position,
      watched_seconds: isDone ? duration : position,
      updated_at: at,
    };
  });
}

/** Course percentage per generated learner (cycled by learner index). */
const PLAN: Record<string, readonly number[]> = {
  'c-cx-101': [100, 100, 67, 100, 33, 0, 100, 67, 0, 100, 33],
  'c-cx-complaints': [100, 50, 0, 75, 100, 25, 0, 50, 100, 0, 75],
  'c-cx-standards': [100, 0, 50, 100, 0, 100, 50, 0, 100],
  'c-td-design': [100, 50, 25, 0, 75, 100, 0],
  'c-td-elearning': [67, 0, 100, 33, 0],
  'c-td-classroom': [0, 33, 67, 100, 0, 0],
  'c-ld-foundation': [50, 100, 0, 25, 0],
  'c-ld-middle': [0, 0, 33, 67, 100],
  'c-ld-communication': [100, 67, 33, 0, 100, 0],
};

/** Free-text answers by question id. */
const TEXT_ANSWERS: Record<string, readonly string[]> = {
  'cpl-story': [
    'Khách phàn nàn đơn hàng giao trễ hai ngày. Tôi sẽ xin lỗi trước, rồi báo ngay thời gian giao mới.',
    'Khách bực vì phải chờ tổng đài lâu. Lần sau tôi sẽ cảm ơn khách đã kiên nhẫn trước khi hỏi thông tin.',
    'Khách nhận sai màu sản phẩm. Tôi sẽ đề nghị đổi tận nhà thay vì yêu cầu khách mang ra cửa hàng.',
    'Khách chê nhân viên thiếu nhiệt tình. Tôi sẽ nghe hết, ghi lại và hẹn gọi lại trong ngày.',
    'Khách bị trừ tiền hai lần. Tôi sẽ kiểm tra ngay khi khách còn trên máy và xác nhận hoàn tiền.',
    'Khách phàn nàn trên mạng xã hội. Tôi sẽ trả lời công khai ngắn gọn rồi mời khách nhắn riêng để xử lý.',
  ],
  'std-feedback': [
    'Nên có thêm ví dụ về cách chào khách qua điện thoại.',
    'Quy chuẩn trang phục cho ca cuối tuần cần rõ hơn.',
    'Mong có bản tóm tắt một trang để dán ở quầy.',
  ],
};
const FALLBACK_TEXT = 'Không có ý kiến thêm.';

/** Option index per single-choice answer: mostly the first options (the positive ones). */
const SINGLE_PICKS = [0, 1, 0, 0, 2, 1, 0, 1, 3, 0] as const;

function answersFor(questions: SurveyQuestion[], seed: number): SurveyAnswer[] {
  return questions.map((question, q): SurveyAnswer => {
    const empty = {question_id: question.id, text: null, option_ids: []};
    if (question.kind === 'text') {
      if (!question.is_required && seed % 3 === 0) return empty;
      const pool = TEXT_ANSWERS[question.id] ?? [];
      return {...empty, text: pool[(seed + q) % (pool.length || 1)] ?? FALLBACK_TEXT};
    }
    const options = question.options.map(option => option.id);
    if (question.kind === 'single') {
      const pick = (SINGLE_PICKS[(seed + q) % SINGLE_PICKS.length] ?? 0) % options.length;
      return {...empty, option_ids: options.slice(pick, pick + 1)};
    }
    const chosen = options.filter((_, index) => (seed + index * 2 + q) % 3 !== 0);
    const fallback = question.is_required ? options.slice(0, 1) : [];
    return {...empty, option_ids: chosen.length ? chosen : fallback};
  });
}

/** A day in November 2026, before "today" in the mock (spread by learner and course). */
function activityDate(learnerIndex: number, courseIndex: number): string {
  const day = 8 + ((learnerIndex + courseIndex * 3) % 18);
  const hour = 1 + ((learnerIndex + courseIndex) % 9);
  return `2026-11-${String(day).padStart(2, '0')}T${String(hour).padStart(2, '0')}:${learnerIndex % 2 ? '15' : '40'}:00Z`;
}

/** Progress, survey answers and certificates of the generated learners in their courses. */
export function generatedActivity(learners: UserRecord[], courses: CourseRecord[]) {
  const progress: LessonProgressRecord[] = [];
  const responses: SurveyResponseRecord[] = [];
  const certificates: CertificateRecord[] = [];

  learners.forEach((learner, learnerIndex) => {
    if (learner.password === null) return; // invited, never signed in
    courses.forEach((course, courseIndex) => {
      const plan = PLAN[course.id];
      const percent = plan?.[learnerIndex % plan.length] ?? 0;
      if (percent === 0) return;
      const at = activityDate(learnerIndex, courseIndex);
      const records = courseProgress(course, learner.id, percent, at);
      progress.push(...records);

      const completed = new Set(
        records.filter(r => r.status === 'completed').map(r => r.lesson_id),
      );
      course.modules
        .flatMap(m => m.lessons)
        .forEach(lesson => {
          if (!lesson.survey || !completed.has(lesson.id)) return;
          responses.push({
            user_id: learner.id,
            lesson_id: lesson.id,
            submitted_at: at,
            answers: answersFor(lesson.survey.questions, learnerIndex),
          });
        });
      if (percent === 100) {
        certificates.push({
          id: `cert-${learner.id.replace('u-', '')}-${course.id.replace('c-cx-', '')}`,
          user_id: learner.id,
          course_id: course.id,
          issued_at: at,
        });
      }
    });
  });

  return {progress, responses, certificates};
}
