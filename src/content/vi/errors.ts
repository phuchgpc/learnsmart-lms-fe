export const errors = {
  generic: {
    title: 'Đã có lỗi xảy ra',
    description: 'Vui lòng thử lại. Nếu lỗi tiếp diễn, hãy liên hệ quản trị viên.',
  },
  network: {
    title: 'Không thể kết nối máy chủ',
    description: 'Kiểm tra kết nối mạng của bạn rồi thử lại.',
  },
  notFound: {
    title: 'Không tìm thấy trang',
    description: 'Đường dẫn không tồn tại hoặc đã bị thay đổi.',
  },
  forbidden: {
    title: 'Bạn không có quyền truy cập',
    description: 'Tài khoản của bạn chưa được cấp quyền cho chức năng này.',
  },
  sessionExpired: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
  retryIn: (minutes: number) => `Thử lại sau ${minutes} phút.`,
} as const;
