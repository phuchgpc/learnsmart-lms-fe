import {env} from './env';

/**
 * Areas whose backend endpoints do not exist yet. They run on the mock backend
 * (`VITE_API_MOCK=true`) and stay hidden against the real one, so a user never meets a page
 * that can only fail. Turn one on here when its endpoints ship.
 *
 * Shipped (always on): certificates, course settings, course reports and the learners table of a
 * course (`/groups/{g}/courses/{c}/report/` and `/learners/`).
 */
export const features = {
  /** The global `/dashboard/` and the per-learner progress page (`/learners/{id}/progress/`). */
  dashboard: env.useMock,
  /** A group's accent color (`accent_color` on `/groups/`): the picker in "Chỉnh sửa lớp học". */
  groupAccent: true,
  /** Employee ID (`eid` on learners and `/me/`): the field in "Thêm học viên" / "Sửa thông tin" and the import column. */
  employeeCode: true,
  /** Sorting learners by `eid` (the real backend sorts by name, email and date only). */
  employeeCodeOrdering: env.useMock,
  /** `POST /me/avatar/`: "Đổi ảnh" on the profile page (removing works on the real backend). */
  avatarUpload: env.useMock,
  /** `GET /me/contacts/`: the group admins' names and emails on the support page. */
  supportContacts: env.useMock,
} as const;
