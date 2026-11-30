import {HttpResponse, http, type PathParams} from 'msw';
import {
  STAFF_MODULES,
  type StaffMember,
  type StaffModule,
  type StaffScopeOptions,
  type StaffStatus,
} from '@/features/admin-staff/model/types';
import {endpoints} from '@/lib/api/endpoints';
import type {CourseRecord, UserRecord} from '../data/records';
import {commit, db, findUser, findUserByEmail, newId} from '../db';
import {issueLink} from '../lib/emailLinks';
import {
  apiError,
  apiPath,
  EMAIL_PATTERN,
  matches,
  noContent,
  nowIso,
  paginate,
  permissionDenied,
  queryParams,
  readJson,
  throttled,
  validationError,
} from '../lib/http';
import {withUser, type UserResolver} from '../lib/session';
import {hit} from '../lib/throttle';

/**
 * Staff and module permissions (proposed: docs/staff-api-de-xuat.md). Master admin only.
 * Rights live where the rest of the mock reads them: `groups.admin_id` (one admin per group)
 * and `courseAdmins`; `staff` is the list of accounts with staff status.
 */

const STATUSES: readonly StaffStatus[] = ['active', 'pending', 'locked'];

export function staffStatus(user: UserRecord): StaffStatus {
  if (!user.is_active) return 'locked';
  return user.password === null ? 'pending' : 'active';
}

const byName = (a: {name: string}, b: {name: string}) => a.name.localeCompare(b.name, 'vi');
const byTitle = (a: {title: string}, b: {title: string}) => a.title.localeCompare(b.title, 'vi');

function toStaffMember(user: UserRecord): StaffMember {
  const record = db.staff.find(row => row.user_id === user.id);
  const courses = db.courseAdmins
    .filter(row => row.user_id === user.id)
    .map(row => db.courses.find(course => course.id === row.course_id))
    .filter((course): course is CourseRecord => Boolean(course));
  return {
    id: user.id,
    email: user.email,
    full_name: user.full_name,
    status: staffStatus(user),
    groups: db.groups
      .filter(group => group.admin_id === user.id)
      .map(({id, name}) => ({id, name}))
      .sort(byName),
    courses: courses.map(({id, title}) => ({id, title})).sort(byTitle),
    last_login: user.last_login,
    created_at: record?.created_at ?? user.created_at,
  };
}

const staffNotFound = () => apiError(404, 'staff_not_found', 'Không tìm thấy staff.');

/** Master admins only (403 for everyone else). */
function withMaster<Params extends PathParams = PathParams>(resolver: UserResolver<Params>) {
  return withUser<Params>(info =>
    info.user.is_master_admin
      ? resolver(info)
      : permissionDenied('Chỉ master admin mới quản lý được staff.'),
  );
}

/** The staff member behind `:userId`, or a 404. */
function findStaff(userId: string): UserRecord | null {
  if (!db.staff.some(row => row.user_id === userId)) return null;
  return findUser(userId) ?? null;
}

interface PermissionsBody {
  group_ids?: unknown;
  course_ids?: unknown;
}

const isIdList = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every(item => typeof item === 'string');

/** Checks the ids; field errors keyed like the API (`permissions` = none at all). */
function readPermissions(body: PermissionsBody) {
  const errors: Record<string, string[]> = {};
  const groupIds = isIdList(body.group_ids) ? [...new Set(body.group_ids)] : null;
  const courseIds = isIdList(body.course_ids) ? [...new Set(body.course_ids)] : null;
  if (!groupIds) errors.group_ids = ['Danh sách nhóm không hợp lệ.'];
  else if (groupIds.some(id => !db.groups.some(group => group.id === id))) {
    errors.group_ids = ['Có nhóm không tồn tại.'];
  }
  if (!courseIds) errors.course_ids = ['Danh sách khoá học không hợp lệ.'];
  else if (courseIds.some(id => !db.courses.some(course => course.id === id))) {
    errors.course_ids = ['Có khoá học không tồn tại.'];
  }
  if (groupIds && courseIds && groupIds.length + courseIds.length === 0) {
    errors.permissions = ['Chọn ít nhất một quyền.'];
  }
  return Object.keys(errors).length
    ? {error: validationError(errors)}
    : {groupIds: groupIds ?? [], courseIds: courseIds ?? []};
}

/**
 * Replaces the user's rights. A group admined by someone else moves to this user (one admin
 * per group); groups the user no longer holds are left without an admin.
 */
function applyPermissions(user: UserRecord, groupIds: string[], courseIds: string[]): void {
  db.groups.forEach(group => {
    if (groupIds.includes(group.id)) group.admin_id = user.id;
    else if (group.admin_id === user.id) group.admin_id = null;
  });
  db.courseAdmins = [
    ...db.courseAdmins.filter(row => row.user_id !== user.id),
    ...courseIds.map(courseId => ({user_id: user.id, course_id: courseId})),
  ];
}

function scopeOptions(): StaffScopeOptions {
  return {
    groups: db.groups
      .map(group => {
        const admin = group.admin_id ? findUser(group.admin_id) : undefined;
        return {
          id: group.id,
          name: group.name,
          admin: admin ? {id: admin.id, full_name: admin.full_name} : null,
        };
      })
      .sort(byName),
    courses: db.courses.map(({id, title}) => ({id, title})).sort(byTitle),
  };
}

const hasModule: Record<StaffModule, (member: StaffMember) => boolean> = {
  groups: member => member.groups.length > 0,
  courses: member => member.courses.length > 0,
};

export const staffHandlers = [
  // Registered before `/staff/:userId/` so "scope-options" is not read as an id.
  http.get(
    apiPath(endpoints.staffScopeOptions),
    withMaster(() => HttpResponse.json(scopeOptions())),
  ),

  http.get(
    apiPath(endpoints.staff),
    withMaster(({request}) => {
      const query = queryParams(request);
      const status = query.get('status');
      const module = query.get('module');
      if (status && !STATUSES.includes(status as StaffStatus)) {
        return validationError({status: ['Trạng thái không hợp lệ.']});
      }
      if (module && !STAFF_MODULES.includes(module as StaffModule)) {
        return validationError({module: ['Module không hợp lệ.']});
      }
      const members = db.staff
        .map(row => findUser(row.user_id))
        .filter((user): user is UserRecord => Boolean(user))
        .map(toStaffMember)
        .filter(member => matches(query.get('search'), member.full_name, member.email))
        .filter(member => !status || member.status === status)
        .filter(member => !module || hasModule[module as StaffModule](member))
        .sort((a, b) => a.full_name.localeCompare(b.full_name, 'vi'));
      return paginate(request, members);
    }),
  ),

  http.post(
    apiPath(endpoints.staff),
    withMaster(async ({request, user}) => {
      const wait = hit('invitation', user.id);
      if (wait) return throttled(wait);
      const body = await readJson<PermissionsBody & {email: string; full_name: string}>(request);
      const email = (body.email ?? '').trim().toLowerCase();
      const fullName = (body.full_name ?? '').trim();
      const errors: Record<string, string[]> = {};
      if (!EMAIL_PATTERN.test(email)) errors.email = ['Nhập địa chỉ email hợp lệ.'];
      if (!fullName) errors.full_name = ['Không được để trống.'];
      if (Object.keys(errors).length) return validationError(errors);
      const permissions = readPermissions(body);
      if (permissions.error) return permissions.error;

      let member = findUserByEmail(email);
      if (member && (member.is_master_admin || member.is_staff)) {
        return apiError(409, 'already_staff', 'Tài khoản này là master admin.');
      }
      if (member && db.staff.some(row => row.user_id === member?.id)) {
        return apiError(409, 'already_staff', 'Tài khoản này đã là staff.');
      }
      if (!member) {
        member = {
          id: newId('u'),
          email,
          full_name: fullName,
          password: null,
          is_active: true,
          is_staff: false,
          avatar_url: null,
          created_at: nowIso(),
          last_login: null,
        };
        db.users.push(member);
      }
      // New accounts, and existing ones that never set a password, get an invitation.
      if (member.password === null && member.is_active) issueLink('invitation', member);
      db.staff.push({user_id: member.id, created_at: nowIso()});
      applyPermissions(member, permissions.groupIds, permissions.courseIds);
      commit();
      return HttpResponse.json(toStaffMember(member), {status: 201});
    }),
  ),

  http.get(
    apiPath(endpoints.staffMember(':userId')),
    withMaster<{userId: string}>(({params}) => {
      const member = findStaff(params.userId);
      return member ? HttpResponse.json(toStaffMember(member)) : staffNotFound();
    }),
  ),

  http.patch(
    apiPath(endpoints.staffMember(':userId')),
    withMaster<{userId: string}>(async ({request, params}) => {
      const member = findStaff(params.userId);
      if (!member) return staffNotFound();
      const {full_name: fullName} = await readJson<{full_name: string}>(request);
      if (fullName !== undefined) {
        if (!fullName.trim()) return validationError({full_name: ['Không được để trống.']});
        member.full_name = fullName.trim();
      }
      commit();
      return HttpResponse.json(toStaffMember(member));
    }),
  ),

  http.put(
    apiPath(endpoints.staffPermissions(':userId')),
    withMaster<{userId: string}>(async ({request, params}) => {
      const member = findStaff(params.userId);
      if (!member) return staffNotFound();
      const permissions = readPermissions(await readJson<PermissionsBody>(request));
      if (permissions.error) return permissions.error;
      applyPermissions(member, permissions.groupIds, permissions.courseIds);
      commit();
      return HttpResponse.json(toStaffMember(member));
    }),
  ),

  http.delete(
    apiPath(endpoints.staffMember(':userId')),
    withMaster<{userId: string}>(({params}) => {
      const member = findStaff(params.userId);
      if (!member) return staffNotFound();
      applyPermissions(member, [], []);
      db.staff = db.staff.filter(row => row.user_id !== member.id);
      commit();
      return noContent();
    }),
  ),

  ...(['lock', 'unlock'] as const).map(action =>
    http.post(
      apiPath(
        action === 'lock' ? endpoints.staffLock(':userId') : endpoints.staffUnlock(':userId'),
      ),
      withMaster<{userId: string}>(({params}) => {
        const member = findStaff(params.userId);
        if (!member) return staffNotFound();
        member.is_active = action === 'unlock';
        commit();
        return noContent();
      }),
    ),
  ),

  http.post(
    apiPath(endpoints.staffResendInvitation(':userId')),
    withMaster<{userId: string}>(({params, user}) => {
      const wait = hit('invitation', user.id);
      if (wait) return throttled(wait);
      const member = findStaff(params.userId);
      if (!member) return staffNotFound();
      if (member.password !== null) {
        return apiError(409, 'already_activated', 'Tài khoản đã được kích hoạt.');
      }
      if (!member.is_active) {
        return apiError(409, 'account_locked', 'Tài khoản đang bị khoá. Hãy mở khoá trước.');
      }
      issueLink('invitation', member);
      return HttpResponse.json({detail: 'Đã gửi lại lời mời.'}, {status: 202});
    }),
  ),
];
