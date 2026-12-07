import {HttpResponse, http} from 'msw';
import type {MeDto} from '@/features/auth/model/types';
import {
  AVATAR_RULES,
  inspectAvatar,
  type AvatarProblem,
} from '@/features/profile/model/avatarImage';
import type {SupportContact} from '@/features/support/model/types';
import {endpoints} from '@/lib/api/endpoints';
import type {UserRecord} from '../data/records';
import {commit, db, findGroup, findUser, findUserByEmail, rolesOf} from '../db';
import {checkLink, consumeLink, issueLink} from '../lib/emailLinks';
import {
  apiError,
  apiPath,
  EMAIL_PATTERN,
  noContent,
  paginate,
  readJson,
  throttled,
  validationError,
} from '../lib/http';
import {validatePassword} from '../lib/password';
import {withUser} from '../lib/session';
import {clearFailures, hit} from '../lib/throttle';

/** /me, password change, password reset, invitation (integration doc §3–§6). */

function toMe(user: UserRecord): MeDto {
  const courseGroup = db.groups.find(group => group.course_admin_id === user.id);
  return {
    id: user.id,
    email: user.email,
    full_name: user.full_name,
    employee_code: user.employee_code ?? null,
    avatar_url: user.avatar_url,
    roles: rolesOf(user),
    admin_groups: db.groups
      .filter(group => group.admin_id === user.id)
      .map(({id, name}) => ({id, name})),
    course_admin_group: courseGroup ? {id: courseGroup.id, name: courseGroup.name} : null,
    is_staff: user.is_staff,
    created_at: user.created_at,
  };
}

const AVATAR_ERRORS: Record<AvatarProblem, string> = {
  type: 'Chỉ nhận ảnh JPEG, PNG hoặc WebP.',
  size: 'Ảnh vượt quá 1 MB.',
  unreadable: 'Không đọc được ảnh.',
  tooSmall: `Ảnh quá nhỏ: mỗi cạnh cần từ ${AVATAR_RULES.minSide} px.`,
  tooLarge: 'Ảnh quá lớn.',
};

/** The mock has no object storage: an avatar is kept as a data URL (it survives a reload). */
function toDataUrl(bytes: Uint8Array, type: string): string {
  let binary = '';
  for (let at = 0; at < bytes.length; at += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(at, at + 0x8000));
  }
  return `data:${type};base64,${btoa(binary)}`;
}

/** Admins of the groups the user is an active member of, except groups they run themselves. */
function contactsOf(userId: string): SupportContact[] {
  return db.memberships
    .filter(member => member.user_id === userId && !member.blocked)
    .flatMap(member => {
      const group = findGroup(member.group_id);
      if (!group || group.admin_id === userId) return [];
      const admin = group.admin_id ? findUser(group.admin_id) : undefined;
      return [
        {
          group: {id: group.id, name: group.name},
          admin: admin ? {full_name: admin.full_name, email: admin.email} : null,
        },
      ];
    })
    .sort((a, b) => a.group.name.localeCompare(b.group.name, 'vi'));
}

interface LinkBody {
  uid?: string;
  token?: string;
  new_password?: string;
}

function missingLinkParams(body: LinkBody) {
  const errors: Record<string, string[]> = {};
  if (!body.uid) errors.uid = ['Trường này là bắt buộc.'];
  if (!body.token) errors.token = ['Trường này là bắt buộc.'];
  return Object.keys(errors).length ? validationError(errors) : null;
}

const isActiveWithPassword = (user: UserRecord) => user.password !== null;
const isPendingInvitee = (user: UserRecord) => user.password === null;

const invalidResetLink = () =>
  apiError(400, 'invalid_reset_link', 'Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.');
const invalidInvitationLink = () =>
  apiError(400, 'invalid_invitation_link', 'Liên kết kích hoạt không hợp lệ hoặc đã hết hạn.');

export const accountHandlers = [
  /* §6 Profile ------------------------------------------------------------- */

  http.get(
    apiPath(endpoints.me),
    withUser(({user}) => HttpResponse.json(toMe(user))),
  ),

  http.patch(
    apiPath(endpoints.me),
    withUser(async ({request, user}) => {
      const body = await readJson<{full_name: string; avatar: string}>(request);
      if (body.full_name !== undefined) {
        if (!body.full_name.trim()) return validationError({full_name: ['Không được để trống.']});
        user.full_name = body.full_name.trim();
      }
      if (body.avatar !== undefined) {
        const valid =
          body.avatar === '' ||
          (body.avatar.startsWith(`users/avatars/${user.id}/`) &&
            /\.(jpe?g|png|webp)$/i.test(body.avatar));
        if (!valid) return validationError({avatar: ['Khoá ảnh đại diện không hợp lệ.']});
        // The mock has no object storage behind the key, so no image URL either way.
        user.avatar_url = null;
      }
      commit();
      return HttpResponse.json(toMe(user));
    }),
  ),

  // Proposed: upload the user's own avatar. The bytes decide what the file is (never its name
  // or declared type); the real backend also re-encodes it (Pillow) before storing it.
  http.post(
    apiPath(endpoints.meAvatar),
    withUser(async ({request, user}) => {
      const wait = hit('upload', user.id);
      if (wait) return throttled(wait);
      const image = (await request.formData()).get('image');
      if (!(image instanceof File)) return validationError({image: ['Chưa chọn ảnh.']});
      const bytes = new Uint8Array(await image.arrayBuffer());
      const checked = inspectAvatar(bytes, bytes.length, {maxBytes: AVATAR_RULES.uploadMaxBytes});
      if ('problem' in checked) return validationError({image: [AVATAR_ERRORS[checked.problem]]});
      user.avatar_url = toDataUrl(bytes, checked.info.type);
      commit();
      return HttpResponse.json(toMe(user));
    }),
  ),

  // Proposed: who to ask for help (support page).
  http.get(
    apiPath(endpoints.meContacts),
    withUser(({request, user}) => paginate(request, contactsOf(user.id))),
  ),

  /* §4 Change password ------------------------------------------------------- */

  http.post(
    apiPath(endpoints.mePassword),
    withUser(async ({request, user}) => {
      const wait = hit('passwordChange', user.id);
      if (wait) return throttled(wait);
      const body = await readJson<{old_password: string; new_password: string}>(request);
      if (body.old_password !== user.password) {
        return apiError(400, 'invalid_old_password', 'Mật khẩu hiện tại không đúng.');
      }
      const problems = validatePassword(body.new_password ?? '', user.email);
      if (problems.length) return validationError({new_password: problems});
      user.password = body.new_password ?? null;
      commit();
      return noContent();
    }),
  ),

  /* §3 Forgot / reset password ------------------------------------------------- */

  http.post(apiPath(endpoints.passwordReset.request), async ({request}) => {
    const wait = hit('passwordReset');
    if (wait) return throttled(wait);
    const {email = ''} = await readJson<{email: string}>(request);
    if (!EMAIL_PATTERN.test(email.trim())) {
      return validationError({email: ['Nhập địa chỉ email hợp lệ.']});
    }
    const user = findUserByEmail(email);
    if (user?.is_active) issueLink('reset', user);
    // Same answer whether or not the account exists.
    return HttpResponse.json(
      {detail: 'Nếu email thuộc về một tài khoản, liên kết đặt lại đã được gửi.'},
      {status: 202},
    );
  }),

  http.post(apiPath(endpoints.passwordReset.validate), async ({request}) => {
    const wait = hit('passwordReset');
    if (wait) return throttled(wait);
    const body = await readJson<LinkBody>(request);
    const missing = missingLinkParams(body);
    if (missing) return missing;
    const user = checkLink('reset', body.uid as string, body.token as string, isActiveWithPassword);
    return user ? noContent() : invalidResetLink();
  }),

  http.post(apiPath(endpoints.passwordReset.confirm), async ({request}) => {
    const wait = hit('passwordReset');
    if (wait) return throttled(wait);
    const body = await readJson<LinkBody>(request);
    const missing = missingLinkParams(body);
    if (missing) return missing;
    const user = checkLink('reset', body.uid as string, body.token as string, isActiveWithPassword);
    if (!user) return invalidResetLink();
    const problems = validatePassword(body.new_password ?? '', user.email);
    if (problems.length) return validationError({new_password: problems});

    user.password = body.new_password ?? null;
    consumeLink('reset', user.id, body.token as string);
    clearFailures(user.email); // unlocks a login lockout
    commit();
    return noContent();
  }),

  /* §5 Invitation ----------------------------------------------------------------- */

  http.post(apiPath(endpoints.invitation.validate), async ({request}) => {
    const wait = hit('passwordReset');
    if (wait) return throttled(wait);
    const body = await readJson<LinkBody>(request);
    const missing = missingLinkParams(body);
    if (missing) return missing;
    const user = checkLink(
      'invitation',
      body.uid as string,
      body.token as string,
      isPendingInvitee,
    );
    return user ? noContent() : invalidInvitationLink();
  }),

  http.post(apiPath(endpoints.invitation.accept), async ({request}) => {
    const wait = hit('passwordReset');
    if (wait) return throttled(wait);
    const body = await readJson<LinkBody>(request);
    const missing = missingLinkParams(body);
    if (missing) return missing;
    const user = checkLink(
      'invitation',
      body.uid as string,
      body.token as string,
      isPendingInvitee,
    );
    if (!user) return invalidInvitationLink();
    const problems = validatePassword(body.new_password ?? '', user.email);
    if (problems.length) return validationError({new_password: problems});

    user.password = body.new_password ?? null;
    consumeLink('invitation', user.id, body.token as string);
    commit();
    return noContent();
  }),
];
