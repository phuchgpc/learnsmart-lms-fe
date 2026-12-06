import {HttpResponse, http} from 'msw';
import {
  LEARNER_IMPORT_RULES,
  LEARNER_ORDERINGS,
  type GroupLearner,
  type ImportResult,
  type LearnerOrdering,
} from '@/features/admin-users/model/types';
import {endpoints} from '@/lib/api/endpoints';
import type {GroupRecord, MembershipRecord, UserRecord} from '../data/records';
import {commit, db, findUser, findUserByEmail, membership, newId, seatsUsed} from '../db';
import {issueLink} from '../lib/emailLinks';
import {resolveGroup} from '../lib/groupAccess';
import {
  apiError,
  apiPath,
  EMAIL_PATTERN,
  matches,
  noContent,
  nowIso,
  paginate,
  queryParams,
  readJson,
  throttled,
  validationError,
} from '../lib/http';
import {withUser} from '../lib/session';
import {hit} from '../lib/throttle';

/** Learners of a group (integration doc §8.2). Every call names the group. */

export function toLearner(group: GroupRecord, member: MembershipRecord): GroupLearner | null {
  const user = findUser(member.user_id);
  if (!user) return null;
  return {
    id: user.id,
    email: user.email,
    full_name: user.full_name,
    status: user.password === null ? 'pending' : member.blocked ? 'blocked' : 'active',
    is_group_admin: group.admin_id === user.id,
    is_staff: Boolean(member.is_staff),
    last_login: user.last_login,
    joined_at: member.joined_at,
  };
}

const COMPARATORS: Record<LearnerOrdering, (a: GroupLearner, b: GroupLearner) => number> = {
  created_at: (a, b) => a.joined_at.localeCompare(b.joined_at),
  '-created_at': (a, b) => b.joined_at.localeCompare(a.joined_at),
  full_name: (a, b) => a.full_name.localeCompare(b.full_name, 'vi'),
  '-full_name': (a, b) => b.full_name.localeCompare(a.full_name, 'vi'),
  email: (a, b) => a.email.localeCompare(b.email),
  '-email': (a, b) => b.email.localeCompare(a.email),
};

const learnerNotFound = () => apiError(404, 'learner_not_found', 'Không tìm thấy học viên.');
const seatLimitReached = () => apiError(409, 'seat_limit_reached', 'Nhóm đã hết chỗ.');

/** Resolve group (admin) + the target member, refusing the group admin and oneself. */
function resolveTarget(
  groupId: string | null | undefined,
  userId: string,
  actor: UserRecord,
  {protectAdmin}: {protectAdmin: boolean},
) {
  const {group, error} = resolveGroup(groupId, actor, 'admin');
  if (error) return {error};
  const member = membership(group.id, userId);
  if (!member) return {error: learnerNotFound()};
  if (protectAdmin && userId === actor.id) {
    return {error: apiError(400, 'cannot_target_self', 'Không thể thực hiện với chính mình.')};
  }
  if (protectAdmin && userId === group.admin_id) {
    return {
      error: apiError(400, 'cannot_target_group_admin', 'Không thể thực hiện với group admin.'),
    };
  }
  return {group, member};
}

function isNewMemberAllowed(group: GroupRecord, count = 1): boolean {
  return seatsUsed(group) + count <= group.seat_limit;
}

/** Adds an existing or new account to the group; new accounts get an invitation. */
function addMember(group: GroupRecord, email: string, fullName: string): UserRecord {
  let user = findUserByEmail(email);
  if (!user) {
    user = {
      id: newId('u'),
      email: email.trim().toLowerCase(),
      full_name: fullName.trim(),
      password: null,
      is_active: true,
      is_staff: false,
      avatar_url: null,
      created_at: nowIso(),
      last_login: null,
    };
    db.users.push(user);
  }
  db.memberships.push({group_id: group.id, user_id: user.id, blocked: false, joined_at: nowIso()});
  if (user.password === null) issueLink('invitation', user);
  return user;
}

/* CSV import (the mock reads CSV only; the backend also takes XLSX). */

function parseCsv(text: string): string[][] {
  return text
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .filter(line => line.trim())
    .map(line => line.split(',').map(cell => cell.trim().replace(/^"|"$/g, '')));
}

const invalidImport = (message: string, errors: Record<string, string[]> | null = null) =>
  apiError(400, 'invalid_import_file', message, errors);

export const learnerManagementHandlers = [
  // Registered before `/learners/:userId/` so "import-template" is not read as an id.
  http.get(
    apiPath(endpoints.learnersImportTemplate),
    withUser(() => {
      const csv = '\uFEFFemail,full_name\nhoc.vien@example.com,Nguyễn Văn A\n';
      return new HttpResponse(csv, {
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': 'attachment; filename="learners-template.csv"',
        },
      });
    }),
  ),

  http.post(
    apiPath(endpoints.learnersImport),
    withUser(async ({request, user}) => {
      const form = await request.formData();
      const {group, error} = resolveGroup(form.get('group') as string | null, user, 'admin');
      if (error) return error;
      const file = form.get('file');
      if (!(file instanceof File)) return validationError({file: ['Chưa chọn file.']});
      if (file.size > LEARNER_IMPORT_RULES.maxBytes) return invalidImport('File vượt quá 2 MB.');
      if (!file.name.toLowerCase().endsWith('.csv')) {
        return invalidImport('Bản giả lập chỉ đọc được file CSV.');
      }

      const [header = [], ...rows] = parseCsv(await file.text());
      const emailColumn = header.findIndex(cell => cell.toLowerCase() === 'email');
      const nameColumn = header.findIndex(cell => cell.toLowerCase() === 'full_name');
      if (emailColumn < 0 || nameColumn < 0) {
        return invalidImport('Thiếu cột email hoặc full_name. Hãy dùng file mẫu.');
      }
      if (rows.length > LEARNER_IMPORT_RULES.maxRows) return invalidImport('File quá 500 dòng.');

      const errors: Record<string, string[]> = {};
      const skipped: ImportResult['skipped'] = [];
      const toAdd: {email: string; fullName: string}[] = [];
      const seen = new Set<string>();

      rows.forEach((cells, index) => {
        const row = index + 2; // 1-based, after the header
        const email = (cells[emailColumn] ?? '').toLowerCase();
        const fullName = cells[nameColumn] ?? '';
        const problems = [
          ...(EMAIL_PATTERN.test(email) ? [] : ['Email không hợp lệ.']),
          ...(fullName ? [] : ['Thiếu họ tên.']),
        ];
        if (problems.length) {
          errors[`row_${row}`] = problems;
          return;
        }
        const existing = findUserByEmail(email);
        if (seen.has(email)) skipped.push({row, email, reason: 'duplicate_in_file'});
        else if (existing && membership(group.id, existing.id)) {
          skipped.push({row, email, reason: 'already_member'});
        } else toAdd.push({email, fullName});
        seen.add(email);
      });

      if (Object.keys(errors).length) return invalidImport('File có dòng không hợp lệ.', errors);
      if (!isNewMemberAllowed(group, toAdd.length)) return seatLimitReached();

      toAdd.forEach(({email, fullName}) => addMember(group, email, fullName));
      commit();
      const result: ImportResult = {added: toAdd.length, restored: 0, skipped};
      return HttpResponse.json(result, {status: 201});
    }),
  ),

  http.get(
    apiPath(endpoints.learners),
    withUser(({request, user}) => {
      const query = queryParams(request);
      const {group, error} = resolveGroup(query.get('group'), user, 'admin');
      if (error) return error;
      const status = query.get('status');
      const ordering = (query.get('ordering') ?? '-created_at') as LearnerOrdering;
      if (!LEARNER_ORDERINGS.includes(ordering)) {
        return validationError({ordering: ['Giá trị sắp xếp không hợp lệ.']});
      }
      const learners = db.memberships
        .filter(m => m.group_id === group.id)
        .map(m => toLearner(group, m))
        .filter((learner): learner is GroupLearner => learner !== null)
        .filter(learner => !status || learner.status === status)
        .filter(learner => matches(query.get('search'), learner.full_name, learner.email))
        .sort(COMPARATORS[ordering]);
      return paginate(request, learners);
    }),
  ),

  http.post(
    apiPath(endpoints.learners),
    withUser(async ({request, user}) => {
      const wait = hit('invitation', user.id);
      if (wait) return throttled(wait);
      const body = await readJson<{group: string; email: string; full_name: string}>(request);
      const {group, error} = resolveGroup(body.group, user, 'admin');
      if (error) return error;

      const errors: Record<string, string[]> = {};
      if (!EMAIL_PATTERN.test(body.email?.trim() ?? ''))
        errors.email = ['Nhập địa chỉ email hợp lệ.'];
      if (!body.full_name?.trim()) errors.full_name = ['Không được để trống.'];
      if (Object.keys(errors).length) return validationError(errors);

      const existing = findUserByEmail(body.email as string);
      if (existing && membership(group.id, existing.id)) {
        return apiError(409, 'already_member', 'Học viên đã ở trong nhóm.');
      }
      if (!isNewMemberAllowed(group)) return seatLimitReached();

      const added = addMember(group, body.email as string, body.full_name as string);
      commit();
      return HttpResponse.json(toLearner(group, membership(group.id, added.id)!), {status: 201});
    }),
  ),

  http.get(
    apiPath(endpoints.learner(':userId')),
    withUser<{userId: string}>(({request, params, user}) => {
      const {group, error} = resolveGroup(queryParams(request).get('group'), user, 'admin');
      if (error) return error;
      const member = membership(group.id, params.userId);
      return member ? HttpResponse.json(toLearner(group, member)) : learnerNotFound();
    }),
  ),

  http.patch(
    apiPath(endpoints.learner(':userId')),
    withUser<{userId: string}>(async ({request, params, user}) => {
      const body = await readJson<{group: string; full_name: string}>(request);
      const groupId = queryParams(request).get('group') ?? body.group;
      const target = resolveTarget(groupId, params.userId, user, {protectAdmin: false});
      if (target.error) return target.error;
      const fullName = body.full_name?.trim();
      if (!fullName) return validationError({full_name: ['Không được để trống.']});
      const learner = findUser(params.userId)!;
      learner.full_name = fullName;
      commit();
      return HttpResponse.json(toLearner(target.group, target.member));
    }),
  ),

  http.delete(
    apiPath(endpoints.learner(':userId')),
    withUser<{userId: string}>(({request, params, user}) => {
      const groupId = queryParams(request).get('group');
      const target = resolveTarget(groupId, params.userId, user, {protectAdmin: true});
      if (target.error) return target.error;
      db.memberships = db.memberships.filter(m => m !== target.member);
      commit();
      return noContent();
    }),
  ),

  ...(['block', 'unblock'] as const).map(action =>
    http.post(
      apiPath(
        action === 'block'
          ? endpoints.learnerBlock(':userId')
          : endpoints.learnerUnblock(':userId'),
      ),
      withUser<{userId: string}>(async ({request, params, user}) => {
        const {group: groupId} = await readJson<{group: string}>(request);
        const target = resolveTarget(groupId, params.userId, user, {protectAdmin: true});
        if (target.error) return target.error;
        target.member.blocked = action === 'block';
        commit();
        return noContent();
      }),
    ),
  ),

  http.post(
    apiPath(endpoints.learnerStaff(':userId')),
    withUser<{userId: string}>(async ({request, params, user}) => {
      const {group: groupId} = await readJson<{group: string}>(request);
      const target = resolveTarget(groupId, params.userId, user, {protectAdmin: true});
      if (target.error) return target.error;
      if (target.member.blocked) {
        return apiError(400, 'cannot_be_staff', 'Học viên đang bị khoá, không thể làm nhân sự.');
      }
      target.member.is_staff = true;
      commit();
      return HttpResponse.json(toLearner(target.group, target.member));
    }),
  ),

  http.delete(
    apiPath(endpoints.learnerStaff(':userId')),
    withUser<{userId: string}>(({request, params, user}) => {
      const target = resolveTarget(queryParams(request).get('group'), params.userId, user, {
        protectAdmin: true,
      });
      if (target.error) return target.error;
      target.member.is_staff = false;
      commit();
      return HttpResponse.json(toLearner(target.group, target.member));
    }),
  ),

  http.post(
    apiPath(endpoints.learnerResendInvitation(':userId')),
    withUser<{userId: string}>(async ({request, params, user}) => {
      const wait = hit('invitation', user.id);
      if (wait) return throttled(wait);
      const {group: groupId} = await readJson<{group: string}>(request);
      const target = resolveTarget(groupId, params.userId, user, {protectAdmin: false});
      if (target.error) return target.error;
      const learner = findUser(params.userId)!;
      if (learner.password !== null) {
        return apiError(409, 'already_activated', 'Tài khoản đã được kích hoạt.');
      }
      if (target.member.blocked) {
        return apiError(409, 'account_locked', 'Tài khoản đang bị khoá. Hãy mở khoá trước.');
      }
      issueLink('invitation', learner);
      return HttpResponse.json({detail: 'Đã gửi lại lời mời.'}, {status: 202});
    }),
  ),
];
