/** Learner profile (account menu → "Hồ sơ"). */
export const profile = {
  pageTitle: 'Hồ sơ của tôi',
  description: 'Thông tin tài khoản, khoá học đã hoàn thành và chứng chỉ của bạn.',

  info: {
    title: 'Thông tin cá nhân',
    employeeCode: (code: string) => `Mã số nhân viên: ${code}`,
    lockedNote: 'Họ tên, email và mã số nhân viên do quản trị viên lớp học cập nhật.',
    askAdmin: 'Liên hệ quản trị viên lớp học nếu bạn cần thay đổi thông tin.',
    changeAvatar: 'Đổi ảnh đại diện',
    removeAvatar: 'Xoá ảnh',
    avatarRemoved: 'Đã xoá ảnh đại diện.',
  },

  avatar: {
    title: 'Đổi ảnh đại diện',
    subtitle: 'Ảnh được cắt vuông ở giữa và thu nhỏ trước khi tải lên.',
    file: 'Chọn ảnh',
    hint: 'JPG, PNG hoặc WebP, tối đa 5 MB, mỗi cạnh từ 128 px.',
    preview: 'Ảnh sau khi lưu',
    preparing: 'Đang kiểm tra ảnh…',
    submit: 'Lưu ảnh',
    saved: 'Đã đổi ảnh đại diện.',
    fileRequired: 'Vui lòng chọn ảnh.',
    problems: {
      type: 'Tệp không phải ảnh JPG, PNG hoặc WebP. Hãy chọn ảnh khác.',
      size: 'Ảnh vượt quá 5 MB. Hãy chọn ảnh nhẹ hơn.',
      unreadable: 'Không đọc được ảnh này. Tệp có thể bị hỏng.',
      tooSmall: 'Ảnh quá nhỏ: mỗi cạnh cần từ 128 px.',
      tooLarge: 'Ảnh quá lớn để xử lý. Hãy chọn ảnh nhỏ hơn.',
    },
  },

  completed: {
    title: 'Khoá học đã hoàn thành',
    listLabel: 'Danh sách khoá học đã hoàn thành',
    openCourse: 'Xem khoá học',
    openCourseFor: (title: string) => `Xem khoá học ${title}`,
    empty: {
      title: 'Chưa hoàn thành khoá học nào',
    },
  },

  certificates: {
    title: 'Giấy chứng nhận',
  },

  logout: 'Đăng xuất',
} as const;
