import {HttpResponse, http, type PathParams} from 'msw';
import {
  dimensionProblem,
  fileProblem,
  orientationFor,
} from '@/features/admin-certificates/model/background';
import {
  DATE_FORMATS,
  EMPLOYEE_CODE_PREFIX_MAX,
  FONT_SIZE_LIMITS,
  TEXT_ALIGNS,
  TEXT_COLORS,
  type CertificateField,
  type CertificateFields,
  type CertificateTemplateSummary,
  type TemplateKind,
} from '@/features/admin-certificates/model/types';
import type {DownloadLink} from '@/features/learner/model/types';
import {endpoints} from '@/lib/api/endpoints';
import type {CourseRecord} from '../data/records';
import {commit, db} from '../db';
import {renderCertificatePdf} from '../lib/certificatePdf';
import {
  DEFAULT_EMPLOYEE_CODE_FIELD,
  effectiveTemplate,
  storeBackground,
  templateRecordOf,
  toCertificateTemplate,
} from '../lib/certificateTemplates';
import {
  apiError,
  apiPath,
  matches,
  noContent,
  nowIso,
  paginate,
  permissionDenied,
  queryParams,
  validationError,
} from '../lib/http';
import {withUser, type UserResolver} from '../lib/session';

/**
 * Certificate template per course (proposed catalog API §7, SAD 5.7: master admin only). The
 * PDF itself is drawn in the browser; the real backend uses ReportLab.
 */

const LINK_TTL_MS = 10 * 60_000;
/** Printed on the sample PDF. */
const SAMPLE_NAME = 'Nguyễn Thị Phương Thảo';
const SAMPLE_EMPLOYEE_CODE = 'NV-0012';

const KINDS: readonly TemplateKind[] = ['custom', 'default'];

const BACKGROUND_ERRORS = {
  type: 'Chỉ nhận ảnh PNG hoặc JPEG.',
  size: 'Ảnh vượt quá 10 MB.',
  ratio: 'Ảnh cần đúng tỉ lệ khổ A4 (1 : 1,414), ngang hoặc dọc.',
  resolution: 'Ảnh quá nhỏ để in: cạnh dài cần từ 1600 px.',
} as const;

function withMaster<Params extends PathParams = PathParams>(resolver: UserResolver<Params>) {
  return withUser<Params>(info =>
    info.user.is_master_admin
      ? resolver(info)
      : permissionDenied('Chỉ master admin mới quản lý được mẫu chứng chỉ.'),
  );
}

const findCourse = (courseId: string) => db.courses.find(course => course.id === courseId);
const courseNotFound = () => apiError(404, 'course_not_found', 'Không tìm thấy khoá học.');

function toSummary(course: CourseRecord): CertificateTemplateSummary {
  const record = templateRecordOf(course.id);
  return {
    course_id: course.id,
    course_title: course.title,
    course_status: course.published_at ? 'published' : 'draft',
    thumbnail_url: course.thumbnail_url,
    is_default: !record,
    issued_count: db.certificates.filter(c => c.course_id === course.id).length,
    updated_at: record?.updated_at ?? null,
  };
}

const isFraction = (value: unknown) => typeof value === 'number' && value >= 0 && value <= 1;

/** Checks one field; problems are pushed in Vietnamese, prefixed with the field's name. */
function readField(raw: unknown, label: string, problems: string[]): CertificateField | null {
  const field = (raw ?? {}) as Partial<Record<keyof CertificateField, unknown>>;
  const before = problems.length;
  if (!isFraction(field.x) || !isFraction(field.y)) {
    problems.push(`${label}: vị trí phải nằm trong trang.`);
  }
  const size = field.font_size;
  if (
    typeof size !== 'number' ||
    !Number.isInteger(size) ||
    size < FONT_SIZE_LIMITS.min ||
    size > FONT_SIZE_LIMITS.max
  ) {
    problems.push(`${label}: cỡ chữ từ ${FONT_SIZE_LIMITS.min} đến ${FONT_SIZE_LIMITS.max} pt.`);
  }
  if (typeof field.is_bold !== 'boolean') problems.push(`${label}: thiếu kiểu chữ đậm.`);
  if (!TEXT_ALIGNS.includes(field.align as never)) problems.push(`${label}: căn chữ không hợp lệ.`);
  if (!TEXT_COLORS.includes(field.color as never)) problems.push(`${label}: màu chữ không hợp lệ.`);
  return problems.length === before ? (field as CertificateField) : null;
}

/**
 * The employee code line. Optional in the request: left out, it is not printed (templates
 * saved before the field existed keep working).
 */
function readEmployeeCode(
  raw: unknown,
  problems: string[],
): CertificateFields['employee_code'] | null {
  if (raw === undefined) return {...DEFAULT_EMPLOYEE_CODE_FIELD, is_shown: false};
  const label = 'Mã số nhân viên';
  const field = readField(raw, label, problems);
  const {is_shown: isShown, prefix} = (raw ?? {}) as {is_shown?: unknown; prefix?: unknown};
  const before = problems.length;
  if (typeof isShown !== 'boolean') problems.push(`${label}: thiếu lựa chọn in hay không.`);
  if (typeof prefix !== 'string' || prefix.length > EMPLOYEE_CODE_PREFIX_MAX) {
    problems.push(`${label}: chữ đứng trước mã tối đa ${EMPLOYEE_CODE_PREFIX_MAX} ký tự.`);
  }
  return field && problems.length === before
    ? {...field, is_shown: isShown as boolean, prefix: prefix as string}
    : null;
}

function readFields(json: unknown): {fields: CertificateFields} | {problems: string[]} {
  let raw: Partial<Record<keyof CertificateFields, unknown>>;
  try {
    raw = typeof json === 'string' ? JSON.parse(json) : {};
  } catch {
    return {problems: ['Dữ liệu vị trí không hợp lệ.']};
  }
  const problems: string[] = [];
  const name = readField(raw.learner_name, 'Họ tên học viên', problems);
  const date = readField(raw.completion_date, 'Ngày hoàn thành', problems);
  const format = (raw.completion_date as {format?: unknown} | undefined)?.format;
  if (!DATE_FORMATS.includes(format as never)) {
    problems.push('Ngày hoàn thành: định dạng ngày không hợp lệ.');
  }
  const code = readEmployeeCode(raw.employee_code, problems);
  if (problems.length || !name || !date || !code) return {problems};
  const pick = ({x, y, font_size, is_bold, align, color}: CertificateField) => ({
    x,
    y,
    font_size,
    is_bold,
    align,
    color,
  });
  return {
    fields: {
      learner_name: pick(name),
      employee_code: {...pick(code), is_shown: code.is_shown, prefix: code.prefix},
      completion_date: {
        ...pick(date),
        format: format as CertificateFields['completion_date']['format'],
      },
    },
  };
}

export const certificateTemplateHandlers = [
  http.get(
    apiPath(endpoints.catalogCertificateTemplates),
    withMaster(({request}) => {
      const query = queryParams(request);
      const kind = query.get('template');
      if (kind && !KINDS.includes(kind as TemplateKind)) {
        return validationError({template: ['Loại mẫu không hợp lệ.']});
      }
      const rows = [...db.courses]
        .filter(course => matches(query.get('search'), course.title))
        .sort((a, b) => a.title.localeCompare(b.title, 'vi'))
        .map(toSummary)
        .filter(row => !kind || row.is_default === (kind === 'default'));
      return paginate(request, rows);
    }),
  ),

  http.get(
    apiPath(endpoints.catalogCertificateTemplate(':courseId')),
    withMaster<{courseId: string}>(async ({params}) => {
      const course = findCourse(params.courseId);
      return course ? HttpResponse.json(await toCertificateTemplate(course)) : courseNotFound();
    }),
  ),

  http.put(
    apiPath(endpoints.catalogCertificateTemplate(':courseId')),
    withMaster<{courseId: string}>(async ({request, params, user}) => {
      const course = findCourse(params.courseId);
      if (!course) return courseNotFound();
      const form = await request.formData();
      const errors: Record<string, string[]> = {};

      const read = readFields(form.get('fields'));
      if ('problems' in read) errors.fields = read.problems;

      const existing = templateRecordOf(course.id);
      const background = form.get('background');
      let stored: {url: string; orientation: 'landscape' | 'portrait'} | null = null;
      if (background instanceof File) {
        const problem = fileProblem(background);
        if (problem) errors.background = [BACKGROUND_ERRORS[problem]];
        else {
          try {
            const {url, width, height} = await storeBackground(background);
            const sizeProblem = width && height ? dimensionProblem(width, height) : null;
            if (sizeProblem) errors.background = [BACKGROUND_ERRORS[sizeProblem]];
            else {
              const orientation = width && height ? orientationFor(width, height) : null;
              stored = {url, orientation: orientation ?? 'landscape'};
            }
          } catch {
            errors.background = ['Không đọc được ảnh.'];
          }
        }
      } else if (!existing) {
        errors.background = ['Vui lòng tải ảnh nền lên.'];
      }
      if (Object.keys(errors).length || 'problems' in read) return validationError(errors);

      const record = {
        course_id: course.id,
        background_url: stored?.url ?? existing?.background_url ?? '',
        orientation: stored?.orientation ?? existing?.orientation ?? 'landscape',
        fields: read.fields,
        updated_at: nowIso(),
        updated_by: user.id,
      };
      db.certificateTemplates = [
        ...db.certificateTemplates.filter(template => template.course_id !== course.id),
        record,
      ];
      commit();
      return HttpResponse.json(await toCertificateTemplate(course));
    }),
  ),

  http.delete(
    apiPath(endpoints.catalogCertificateTemplate(':courseId')),
    withMaster<{courseId: string}>(({params}) => {
      if (!findCourse(params.courseId)) return courseNotFound();
      db.certificateTemplates = db.certificateTemplates.filter(
        template => template.course_id !== params.courseId,
      );
      commit();
      return noContent();
    }),
  ),

  // Sample PDF of the saved template (the real backend: a short-lived R2 link).
  http.post(
    apiPath(endpoints.catalogCertificateTemplatePreview(':courseId')),
    withMaster<{courseId: string}>(async ({params}) => {
      const course = findCourse(params.courseId);
      if (!course) return courseNotFound();
      const pdf = await renderCertificatePdf({
        template: await effectiveTemplate(course),
        learnerName: SAMPLE_NAME,
        employeeCode: SAMPLE_EMPLOYEE_CODE,
        issuedAt: nowIso(),
      });
      const url = URL.createObjectURL(pdf);
      setTimeout(() => URL.revokeObjectURL(url), LINK_TTL_MS);
      const link: DownloadLink = {
        url,
        expires_at: new Date(Date.now() + LINK_TTL_MS).toISOString(),
      };
      return HttpResponse.json(link);
    }),
  ),
];
