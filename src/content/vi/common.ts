export const common = {
  appName: 'LearnSmart',
  appTagline: 'Hệ thống quản lý học tập',
  actions: {
    retry: 'Thử lại',
    back: 'Quay lại',
    goHome: 'Về trang chủ',
    save: 'Lưu',
    cancel: 'Huỷ',
    confirm: 'Xác nhận',
    delete: 'Xoá',
    edit: 'Chỉnh sửa',
    create: 'Tạo mới',
    close: 'Đóng',
    openMenu: 'Mở menu',
    showPassword: 'Hiện mật khẩu',
    hidePassword: 'Ẩn mật khẩu',
  },
  areas: {
    /** Admin top bar landmark: the side-nav toggle and the account menu (which switches areas). */
    label: 'Khu vực và tài khoản',
    toLearning: 'Trang học tập',
    toAdmin: 'Trang quản trị',
  },
  sideNav: {
    collapse: 'Thu gọn thanh bên',
    expand: 'Mở rộng thanh bên',
  },
  pagination: 'Phân trang',
  range: (first: number, last: number, total: number) => `${first}–${last} / ${total}`,
  states: {
    loading: 'Đang tải…',
    underConstructionTitle: 'Trang đang được xây dựng',
    underConstructionDescription: 'Nội dung trang này sẽ được bổ sung trong các bước tiếp theo.',
  },
  learningStatus: {
    not_started: 'Chưa học',
    in_progress: 'Đang học',
    completed: 'Hoàn thành',
  },
  /** The person's ID at their company (optional, set by the group admin). */
  employeeCode: {
    label: 'Mã số nhân viên',
    /** Next to a name or an email: "Mã NV XYZ-1001". */
    short: (code: string) => `Mã NV ${code}`,
  },
  roles: {
    learner: 'Học viên',
    group_admin: 'Quản trị viên lớp học',
    course_admin: 'Quản trị viên khoá học',
    master_admin: 'Master admin',
  },
} as const;
