/** Support page (account menu → "Hỗ trợ"): FAQ, then who to contact. */
export const support = {
  pageTitle: 'Hỗ trợ',
  description: 'Câu hỏi thường gặp và người bạn có thể liên hệ khi cần giúp đỡ.',

  faq: {
    title: 'Câu hỏi thường gặp',
    items: [
      {
        id: 'profile',
        question: 'Làm sao để sửa họ tên, email hoặc mã số nhân viên?',
        answer:
          'Bạn không tự sửa được các thông tin này. Hãy gửi email cho quản trị viên lớp học của bạn (xem phần Liên hệ bên dưới) để được cập nhật.',
      },
      {
        id: 'password',
        question: 'Tôi quên mật khẩu thì làm thế nào?',
        answer:
          'Ở trang đăng nhập, chọn "Quên mật khẩu" và nhập email: bạn sẽ nhận được liên kết đặt mật khẩu mới. Khi đang đăng nhập, bạn đổi mật khẩu trong menu tài khoản.',
      },
      {
        id: 'locked-lesson',
        question: 'Vì sao tôi chưa mở được một bài học?',
        answer: 'Một số khoá học yêu cầu học theo thứ tự: hoàn thành bài trước thì bài sau mới mở.',
      },
      {
        id: 'video-seek',
        question: 'Vì sao tôi không tua được video?',
        answer:
          'Video bắt buộc xem hết chỉ cho tua trong đoạn bạn đã xem tới. Xem hết một lần rồi thì bạn tua tự do.',
      },
      {
        id: 'progress',
        question: 'Tiến độ học của tôi có được lưu không?',
        answer:
          'Có. Tiến độ được lưu tự động, bạn có thể dừng và học tiếp sau, kể cả trên thiết bị khác.',
      },
      {
        id: 'survey',
        question: 'Tôi có sửa được bài khảo sát đã gửi không?',
        answer:
          'Không. Mỗi bài khảo sát chỉ gửi được một lần; bạn sẽ nhận được bản sao câu trả lời qua email.',
      },
      {
        id: 'certificates',
        question: 'Khi nào tôi nhận được giấy chứng nhận?',
        answer:
          'Ngay khi bạn hoàn thành toàn bộ bài học của khoá. Bạn xem và tải giấy chứng nhận (PDF) ở trang Hồ sơ.',
      },
    ],
  },

  contacts: {
    title: 'Liên hệ',
    description: 'Quản trị viên lớp học hỗ trợ tài khoản và việc học trong lớp của bạn.',
    listLabel: 'Quản trị viên các lớp của bạn',
    email: (email: string) => `Gửi email cho ${email}`,
    noAdmin: 'Lớp chưa có quản trị viên.',
    empty: 'Bạn chưa thuộc lớp học nào.',
    /** Without the contacts API (real backend for now). */
    fallback: 'Hãy liên hệ quản trị viên lớp học của bạn qua email công ty.',
  },
} as const;
