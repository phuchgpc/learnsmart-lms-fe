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
  },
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
    staff: 'Quản trị viên',
    master_admin: 'Master admin',
  },
} as const;
