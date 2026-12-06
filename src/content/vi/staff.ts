/** Staff and module permissions — Master admin only (item 19, SAD 5.7). */

const modules = {
  groups: {
    label: 'Quản lý lớp',
    description: 'Học viên, topic, thư viện và dashboard của các lớp được giao.',
    scopeLabel: 'Lớp được giao',
    scopeHint: 'Mỗi lớp chỉ có một người quản lý.',
    placeholder: 'Chọn lớp',
    searchPlaceholder: 'Tìm lớp',
    empty: 'Chưa có lớp nào',
    noAdmin: 'Chưa có người quản lý',
    managedBy: (name: string) => `Đang do ${name} quản lý`,
    takeOver: (groups: string) =>
      `${groups} đang do người khác quản lý. Khi lưu, người này sẽ thay họ.`,
    release: (groups: string) =>
      `${groups} sẽ không còn người quản lý cho đến khi bạn giao cho staff khác.`,
  },
  courses: {
    label: 'Quản lý khoá học',
    description:
      'Cài đặt khoá học (bắt buộc hay tuỳ chọn, học theo trình tự hay tự do), topic, learning path và thư viện tài nguyên của một lớp. Không sửa được nội dung khoá học.',
    scopeLabel: 'Lớp được giao',
    scopeHint: 'Mỗi lớp chỉ có một admin khoá học, và mỗi admin khoá học chỉ phụ trách một lớp.',
    placeholder: 'Chọn lớp',
    searchPlaceholder: 'Tìm lớp',
    empty: 'Chưa có lớp nào',
    noAdmin: 'Chưa có admin khoá học',
    managedBy: (name: string) => `Đang do ${name} quản lý khoá học`,
    takeOver: (group: string) =>
      `${group} đang có admin khoá học khác. Khi lưu, người này sẽ thay họ.`,
    release: (group: string) =>
      `${group} sẽ không còn admin khoá học cho đến khi bạn giao cho staff khác.`,
  },
} as const;

/** "A, B" — or "A, B và 3 mục khác" past two names. */
function names(list: readonly string[]): string {
  if (list.length <= 2) return list.join(', ');
  return `${list.slice(0, 2).join(', ')} và ${list.length - 2} mục khác`;
}

export const staff = {
  pageTitle: 'Staff và phân quyền',
  description:
    'Thêm tài khoản staff và cấp quyền theo module. Staff chỉ thấy và quản lý phần được giao.',
  modules,
  names,
  /** After a module's name: " · A, B". */
  scopeSuffix: (list: readonly string[]) => ` · ${names(list)}`,
  permissionsLabel: 'Quyền theo module',
  noMatch: 'Không có kết quả phù hợp',
  noPermission: 'Chưa có quyền nào',
  searchLabel: 'Tìm staff',
  searchPlaceholder: 'Tên hoặc email',
  statusLabel: 'Trạng thái',
  moduleLabel: 'Quyền',
  allStatuses: 'Tất cả trạng thái',
  allModules: 'Tất cả quyền',
  status: {
    active: 'Đang hoạt động',
    pending: 'Chờ kích hoạt',
    locked: 'Đã khoá',
  },
  columns: {
    staff: 'Staff',
    permissions: 'Quyền',
    status: 'Trạng thái',
    lastLogin: 'Đăng nhập gần nhất',
    actions: 'Thao tác',
  },
  neverLoggedIn: 'Chưa đăng nhập',
  rowActions: (name: string) => `Thao tác với ${name}`,
  actions: {
    add: 'Thêm staff',
    edit: 'Sửa quyền',
    rename: 'Đổi tên',
    resend: 'Gửi lại lời mời',
    lock: 'Khoá tài khoản',
    unlock: 'Mở khoá',
    remove: 'Gỡ quyền staff',
  },
  empty: {
    title: 'Chưa có staff',
    description: 'Thêm staff để giao việc quản lý lớp hoặc quản lý khoá học của lớp.',
  },
  noResults: {
    title: 'Không có staff phù hợp',
    description: 'Thử từ khoá hoặc bộ lọc khác.',
    clear: 'Xoá bộ lọc',
  },
  optionsError: 'Không tải được danh sách lớp.',
  add: {
    title: 'Thêm staff',
    subtitle: 'Tài khoản mới sẽ nhận email để tự đặt mật khẩu.',
    email: 'Email',
    fullName: 'Họ và tên',
    fullNameHint: 'Nếu email đã có tài khoản (ví dụ một học viên), tài khoản đó giữ nguyên họ tên.',
    submit: 'Thêm staff',
    invited: (email: string) => `Đã thêm staff và gửi lời mời tới ${email}.`,
    granted: (name: string) => `Đã cấp quyền staff cho ${name}.`,
  },
  rename: {
    title: 'Đổi tên staff',
    fullName: 'Họ và tên',
    submit: 'Lưu',
    success: 'Đã đổi tên.',
  },
  resent: (email: string) => `Đã gửi lại lời mời tới ${email}.`,
  unlocked: 'Đã mở khoá tài khoản.',
  confirmLock: {
    title: (name: string) => `Khoá tài khoản của ${name}?`,
    description:
      'Người này sẽ không đăng nhập được, kể cả vào trang học tập, cho đến khi bạn mở khoá. Quyền được giữ nguyên.',
    action: 'Khoá tài khoản',
    success: 'Đã khoá tài khoản.',
  },
  confirmRemove: {
    title: (name: string) => `Gỡ quyền staff của ${name}?`,
    description:
      'Người này không vào được trang quản trị nữa, các lớp họ đang quản lý sẽ không còn người quản lý (lớp hoặc khoá học). Tài khoản và dữ liệu học tập vẫn được giữ.',
    action: 'Gỡ quyền staff',
    success: (name: string) => `Đã gỡ quyền staff của ${name}.`,
  },
  detail: {
    pageTitle: 'Thông tin staff',
    eyebrow: 'Staff',
    back: 'Danh sách staff',
    addedAt: (date: string) => `Thêm vào ngày ${date}`,
    lastLogin: (date: string) => `Đăng nhập gần nhất ${date}`,
    permissionsTitle: 'Quyền theo module',
    permissionsDescription:
      'Chọn module và phạm vi. Thay đổi có hiệu lực ở lần tải trang tiếp theo của người này.',
    save: 'Lưu quyền',
    discard: 'Bỏ thay đổi',
    saved: 'Đã lưu quyền.',
    notFound: {
      title: 'Không tìm thấy staff',
      description: 'Tài khoản không tồn tại hoặc không còn là staff.',
    },
  },
  validation: {
    emailRequired: 'Vui lòng nhập email.',
    emailInvalid: 'Email không hợp lệ.',
    fullNameRequired: 'Vui lòng nhập họ tên.',
    moduleRequired: 'Chọn ít nhất một quyền.',
    groupsRequired: 'Chọn ít nhất một lớp.',
    coursesRequired: 'Chọn lớp mà người này quản lý khoá học.',
  },
} as const;
