export const auth = {
  login: {
    pageTitle: 'Đăng nhập',
    heading: 'Đăng nhập',
    description: 'Sử dụng email và mật khẩu được cấp để đăng nhập.',
    emailLabel: 'Email',
    emailPlaceholder: 'ban@congty.vn',
    passwordLabel: 'Mật khẩu',
    submit: 'Đăng nhập',
    noSelfSignUp: 'Chưa có tài khoản? Liên hệ quản trị viên để được cấp tài khoản.',
    failedTitle: 'Đăng nhập không thành công',
    validation: {
      emailRequired: 'Vui lòng nhập email.',
      emailInvalid: 'Email không hợp lệ.',
      passwordRequired: 'Vui lòng nhập mật khẩu.',
    },
  },
  changePassword: {
    pageTitle: 'Đổi mật khẩu',
    description: 'Mật khẩu mới cần khác mật khẩu hiện tại.',
  },
  userMenu: {
    label: 'Tài khoản',
    changePassword: 'Đổi mật khẩu',
    logout: 'Đăng xuất',
  },
} as const;
