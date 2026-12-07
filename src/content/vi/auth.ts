export const auth = {
  fields: {
    email: 'Email',
    password: 'Mật khẩu',
    currentPassword: 'Mật khẩu hiện tại',
    newPassword: 'Mật khẩu mới',
    confirmPassword: 'Nhập lại mật khẩu mới',
    passwordHint: 'Ít nhất 8 ký tự, không quá phổ biến, không chỉ gồm số.',
  },
  validation: {
    emailRequired: 'Vui lòng nhập email.',
    emailInvalid: 'Email không hợp lệ.',
    passwordRequired: 'Vui lòng nhập mật khẩu.',
    passwordMismatch: 'Mật khẩu nhập lại không khớp.',
    passwordUnchanged: 'Mật khẩu mới cần khác mật khẩu hiện tại.',
  },
  backToLogin: 'Quay lại đăng nhập',
  login: {
    pageTitle: 'Đăng nhập',
    heading: 'Chào mừng trở lại',
    description: 'Nhập thông tin đăng nhập của bạn bên dưới.',
    noAccount: 'Chưa có tài khoản? Hãy liên hệ quản trị viên lớp học.',
    forgotPassword: 'Quên mật khẩu?',
    submit: 'Đăng nhập',
    /** OAuth error codes (doc §2.3) — server text is English, never shown as is. */
    errors: {
      invalid_grant: 'Email hoặc mật khẩu không đúng.',
      account_locked:
        'Tài khoản tạm khoá 30 phút do nhập sai nhiều lần. Hãy thử lại sau hoặc dùng Quên mật khẩu.',
      too_many_requests: 'Bạn đã thử quá nhiều lần. Vui lòng thử lại sau ít phút.',
      invalid_request: 'Không thể xác minh yêu cầu. Vui lòng thử lại.',
      invalid_client: 'Ứng dụng chưa được cấu hình đúng. Vui lòng báo quản trị viên.',
    },
  },
  forgotPassword: {
    pageTitle: 'Quên mật khẩu',
    heading: 'Quên mật khẩu',
    description: 'Nhập email để nhận liên kết đặt lại mật khẩu.',
    submit: 'Gửi liên kết',
    sent: {
      heading: 'Vui lòng kiểm tra email',
      description: (email: string) =>
        `Nếu ${email} có tài khoản, liên kết đặt lại đã được gửi. Hãy kiểm tra cả thư rác.`,
    },
  },
  resetPassword: {
    pageTitle: 'Đặt lại mật khẩu',
    heading: 'Đặt mật khẩu mới',
    submit: 'Lưu mật khẩu',
    success: 'Đã đổi mật khẩu. Hãy đăng nhập.',
    invalidLink: {
      heading: 'Liên kết đã hết hạn',
      description: 'Liên kết không hợp lệ hoặc đã được dùng. Hãy yêu cầu liên kết mới.',
      action: 'Gửi liên kết mới',
    },
  },
  setPassword: {
    pageTitle: 'Kích hoạt tài khoản',
    heading: 'Tạo mật khẩu',
    description: 'Đặt mật khẩu để bắt đầu học.',
    submit: 'Kích hoạt tài khoản',
    success: 'Tài khoản đã sẵn sàng. Hãy đăng nhập.',
    invalidLink: {
      heading: 'Liên kết không hợp lệ',
      description: 'Lời mời đã hết hạn hoặc đã được dùng. Hãy nhờ quản trị viên gửi lại lời mời.',
    },
  },
  linkCheck: {
    checking: 'Đang kiểm tra liên kết…',
    throttledHeading: 'Tạm thời bị chặn',
    failedHeading: 'Không kiểm tra được liên kết',
  },
  changePassword: {
    pageTitle: 'Đổi mật khẩu',
    submit: 'Cập nhật mật khẩu',
    success: 'Đã đổi mật khẩu.',
  },
  userMenu: {
    label: 'Tài khoản',
    /** Name of the list of the user's admin roles in the menu. */
    roles: 'Vai trò',
    changePassword: 'Đổi mật khẩu',
    logout: 'Đăng xuất',
  },
} as const;
