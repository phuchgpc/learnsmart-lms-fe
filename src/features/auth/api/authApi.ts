import {env} from '@/config/env';
import {endpoints} from '@/lib/api/endpoints';
import {passwordGrant, refreshTokens, revokeTokens} from '@/lib/api/oauth';
import {apiRequest} from '@/lib/api/request';
import type {CurrentUser, EmailLink, LoginCredentials, MeDto} from '../model/types';

/** Integration doc §2–§6. */

function turnstileHeaders(token?: string): Record<string, string> | undefined {
  return token ? {'X-Turnstile-Token': token} : undefined;
}

function toCurrentUser(dto: MeDto): CurrentUser {
  return {
    id: dto.id,
    email: dto.email,
    fullName: dto.full_name,
    employeeCode: dto.employee_code ?? null,
    avatarUrl: dto.avatar_url,
    roles: dto.roles,
    adminGroups: dto.admin_groups,
    courseAdminGroup: dto.course_admin_group ?? null,
    isStaff: dto.is_staff,
    createdAt: dto.created_at,
  };
}

export interface PasswordChange {
  currentPassword: string;
  newPassword: string;
}

export const authApi = {
  /** §2.2 — username is the email (case-insensitive). Password is sent verbatim. */
  async login({email, password, turnstileToken}: LoginCredentials): Promise<void> {
    await passwordGrant(email.trim().toLowerCase(), password, turnstileToken);
  },

  /** Restore a session from the stored refresh token (app start / reload). */
  restoreSession(): Promise<boolean> {
    return refreshTokens();
  },

  /** §2.5 */
  logout(): Promise<void> {
    return revokeTokens();
  },

  /** §6.1 */
  async me(): Promise<CurrentUser> {
    return toCurrentUser(await apiRequest<MeDto>(endpoints.me));
  },

  /** §6.2 — avatar is an R2 object key, '' removes it. */
  async updateMe(changes: {fullName?: string; avatar?: string}): Promise<CurrentUser> {
    const dto = await apiRequest<MeDto>(endpoints.me, {
      method: 'PATCH',
      body: {full_name: changes.fullName, avatar: changes.avatar},
    });
    return toCurrentUser(dto);
  },

  /**
   * Proposed (mock only): the user's own avatar, multipart field `image` (a square JPEG / PNG /
   * WebP the browser has already re-drawn, see features/profile). The server checks the bytes
   * and re-encodes it. 400 `validation_error` (`errors.image`).
   */
  async uploadAvatar(image: Blob): Promise<CurrentUser> {
    const body = new FormData();
    const extension = image.type === 'image/webp' ? 'webp' : 'jpg';
    body.append('image', image, `avatar.${extension}`);
    return toCurrentUser(await apiRequest<MeDto>(endpoints.meAvatar, {method: 'POST', body}));
  },

  /** §6.2 — `avatar: ""` removes the picture. */
  removeAvatar(): Promise<CurrentUser> {
    return authApi.updateMe({avatar: ''});
  },

  /** §4 — other sessions are signed out; this one stays. */
  changePassword({currentPassword, newPassword}: PasswordChange): Promise<void> {
    return apiRequest<void>(endpoints.mePassword, {
      method: 'POST',
      body: {old_password: currentPassword, new_password: newPassword},
    });
  },

  /** §3.1 — always 202, whether or not the email exists. */
  requestPasswordReset(email: string, turnstileToken?: string): Promise<void> {
    return apiRequest<void>(endpoints.passwordReset.request, {
      method: 'POST',
      body: {email: email.trim()},
      headers: turnstileHeaders(turnstileToken),
    });
  },

  /** §3.4 — call once when the page opens (shares the 5 / 30 min throttle). */
  validateResetLink(link: EmailLink): Promise<void> {
    return apiRequest<void>(endpoints.passwordReset.validate, {method: 'POST', body: link});
  },

  /** §3.3 — signs out every device; does not sign in. */
  confirmPasswordReset(link: EmailLink, newPassword: string): Promise<void> {
    return apiRequest<void>(endpoints.passwordReset.confirm, {
      method: 'POST',
      body: {...link, new_password: newPassword},
    });
  },

  /** §5 — same as the reset link, for the invitation email. */
  validateInvitation(link: EmailLink): Promise<void> {
    return apiRequest<void>(endpoints.invitation.validate, {method: 'POST', body: link});
  },

  acceptInvitation(link: EmailLink, newPassword: string): Promise<void> {
    return apiRequest<void>(endpoints.invitation.accept, {
      method: 'POST',
      body: {...link, new_password: newPassword},
    });
  },
};

/** Form field → API field, for server validation errors on password forms. */
export const PASSWORD_FIELD_MAP = {
  currentPassword: 'old_password',
  newPassword: 'new_password',
} as const;

/** Business error codes that belong to one form field. */
export const PASSWORD_CODE_FIELDS = {
  invalid_old_password: 'currentPassword',
} as const;

export const isTurnstileEnabled = Boolean(env.turnstileSiteKey);
