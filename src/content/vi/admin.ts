export const admin = {
  nav: {
    label: 'Điều hướng quản trị',
    sections: {
      overview: 'Tổng quan',
      people: 'Người học',
      learning: 'Nội dung học',
      system: 'Hệ thống',
    },
    dashboard: 'Dashboard',
    users: 'Người dùng',
    groups: 'Nhóm',
    learningPaths: 'Learning path',
    courses: 'Khoá học',
    library: 'Thư viện',
    staff: 'Staff & phân quyền',
  },
  dashboard: {
    pageTitle: 'Dashboard',
    description: 'Thống kê học tập theo phạm vi quản lý của bạn.',
  },
  users: {
    pageTitle: 'Người dùng',
    description: 'Thêm, chỉnh sửa, khoá hoặc mở khoá tài khoản học viên.',
  },
  groups: {
    pageTitle: 'Nhóm',
    description: 'Quản lý nhóm học viên, ảnh cover và learning path được giao.',
  },
  groupDetail: {
    pageTitle: 'Chi tiết nhóm',
    description: 'Thành viên, admin nhóm và learning path của nhóm.',
  },
  learningPaths: {
    pageTitle: 'Learning path',
    description: 'Tạo và sắp xếp các khoá học trong từng learning path.',
  },
  courses: {
    pageTitle: 'Khoá học',
    description: 'Quản lý khoá học, phần học và bài học.',
  },
  courseEditor: {
    pageTitle: 'Chỉnh sửa khoá học',
    description: 'Cấu trúc phần học → bài học (video, SCORM, khảo sát) và mẫu chứng chỉ.',
  },
  library: {
    pageTitle: 'Thư viện tài nguyên',
    description: 'Tất cả video và gói SCORM đã tải lên.',
  },
  staff: {
    pageTitle: 'Staff & phân quyền',
    description: 'Tạo tài khoản staff và cấp quyền theo module.',
  },
} as const;
