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
    toLearning: 'Trang học tập',
    toAdmin: 'Trang quản lý nhóm',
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
  roles: {
    learner: 'Học viên',
    group_admin: 'Quản lý nhóm',
  },
} as const;
