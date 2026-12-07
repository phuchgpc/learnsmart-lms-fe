import {env} from './env';

/**
 * Areas whose backend endpoints do not exist yet (see docs/LMS-bao-cao-tien-do.md). They run on
 * the mock backend (`VITE_API_MOCK=true`) and stay hidden against the real one, so a user never
 * meets a page that can only fail. Turn one on here when its endpoints ship.
 */
export const features = {
  /** `/dashboard/` and the course / learner reports (BE-31). */
  dashboard: env.useMock,
  /** `/me/certificates/` and the course certificate (BE-30). */
  certificates: env.useMock,
  /** A group's accent color (`accent_color` on `/groups/`): the picker in "Chỉnh sửa lớp học". */
  groupAccent: env.useMock,
  /**
   * Employee code (`employee_code` on learners and `/me/`): the field in "Thêm học viên" /
   * "Sửa thông tin", sorting by it, and its column in the import template. Codes the API
   * returns are shown either way.
   */
  employeeCode: env.useMock,
  /** `POST /me/avatar/`: "Đổi ảnh" on the profile page (removing works on the real backend). */
  avatarUpload: env.useMock,
  /** `GET /me/contacts/`: the group admins' names and emails on the support page. */
  supportContacts: env.useMock,
} as const;
