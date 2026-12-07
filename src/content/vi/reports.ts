/** Group admin dashboard and reports. */

const ofLearners = (count: number, total: number) => `${count}/${total} học viên`;

const learnerSearch = {
  searchLabel: 'Tìm học viên',
  searchPlaceholder: 'Tên hoặc email',
  searchPlaceholderWithCode: 'Tên, email hoặc mã nhân viên',
};

export const reports = {
  fraction: (count: number, total: number) => `${count}/${total}`,
  /** Short facts on one line: "Lớp A · 22 học viên". */
  meta: (...parts: string[]) => parts.join(' · '),
  numbered: (index: number, text: string) => `${index}. ${text}`,
  scopeNote:
    'Số liệu tính trên học viên hiện tại của lớp: thành viên chưa bị khoá, không gồm quản lý lớp.',

  dashboard: {
    pageTitle: 'Dashboard',
    description: 'Tiến độ học tập trong các lớp bạn quản lý.',
    groupFilterLabel: 'Lớp',
    allGroups: 'Tất cả lớp học',
    stats: {
      learners: 'Học viên đang hoạt động',
      learnersDetail: (pending: number, blocked: number) =>
        `${pending} chờ kích hoạt · ${blocked} bị khoá`,
      completion: 'Tỉ lệ hoàn thành',
      completionDetail: (completed: number, total: number) =>
        `${completed}/${total} lượt ghi danh đã xong`,
      inProgress: 'Đang học',
      inProgressDetail: (notStarted: number) => `${notStarted} lượt chưa bắt đầu`,
      certificates: 'Chứng chỉ đã cấp',
      surveyResponses: 'Câu trả lời khảo sát',
      seatsLeft: 'Chỗ còn trống',
      seatsDetail: (used: number, limit: number) => `Đã dùng ${used}/${limit} chỗ`,
    },
    enrollmentNote: 'Mỗi học viên với mỗi khoá học được tính là một lượt ghi danh.',
    courses: {
      title: 'Tiến độ theo khoá học',
      description: 'Mỗi dòng là một khoá học của một lớp.',
      columns: {
        course: 'Khoá học',
        learners: 'Học viên',
        completion: 'Hoàn thành',
        status: 'Trạng thái',
        average: 'Tiến độ TB',
        actions: 'Thao tác',
      },
      statusSummary: (inProgress: number, notStarted: number) =>
        `${inProgress} đang học · ${notStarted} chưa học`,
      completionLabel: (title: string, group: string) => `Tỉ lệ hoàn thành ${title} — ${group}`,
      open: 'Xem báo cáo',
      openFor: (title: string, group: string) => `Xem báo cáo ${title} — ${group}`,
      empty: {
        title: 'Chưa có khoá học nào',
        description: 'Quản trị hệ thống chưa gán khoá học cho lớp của bạn.',
      },
    },
    surveys: {
      title: 'Khảo sát',
      description: 'Số học viên đã gửi câu trả lời cho từng bài khảo sát.',
      columns: {
        survey: 'Bài khảo sát',
        responses: 'Đã trả lời',
        actions: 'Thao tác',
      },
      responsesLabel: (title: string, group: string) => `Tỉ lệ trả lời ${title} — ${group}`,
      open: 'Xem kết quả',
      openFor: (title: string, group: string) => `Xem kết quả ${title} — ${group}`,
      empty: {
        title: 'Chưa có bài khảo sát',
        description: 'Các khoá học của lớp chưa có bài khảo sát nào.',
      },
    },
  },

  courseReport: {
    pageTitle: 'Báo cáo khoá học',
    back: 'Khoá học của lớp',
    eyebrow: 'Báo cáo khoá học',
    stats: {
      completed: 'Hoàn thành',
      inProgress: 'Đang học',
      notStarted: 'Chưa học',
      average: 'Tiến độ trung bình',
      ofLearners,
      learners: (count: number) => `${count} học viên`,
    },
    lessons: {
      title: 'Tiến độ từng bài học',
      description:
        'Số học viên đã hoàn thành mỗi bài. Chỗ con số giảm mạnh là nơi học viên dừng lại.',
      columns: {
        lesson: 'Bài học',
        completed: 'Hoàn thành',
        inProgress: 'Đang học',
        actions: 'Thao tác',
      },
      meterLabel: (title: string) => `Học viên hoàn thành bài ${title}`,
      openSurvey: (count: number) => `Xem ${count} câu trả lời`,
      openSurveyFor: (title: string) => `Xem kết quả khảo sát ${title}`,
    },
    learners: {
      title: 'Học viên',
      ...learnerSearch,
      statusLabel: 'Trạng thái học',
      allStatuses: 'Tất cả trạng thái',
      columns: {
        learner: 'Học viên',
        status: 'Trạng thái',
        progress: 'Tiến độ',
        lastActivity: 'Hoạt động gần nhất',
        certificate: 'Chứng chỉ',
      },
      lessonsDone: (done: number, total: number) => `${done}/${total} bài`,
      progressLabel: (name: string) => `Tiến độ của ${name}`,
      noActivity: 'Chưa học',
      noCertificate: '—',
      issued: 'Đã cấp',
      downloadCertificate: (name: string) => `Tải chứng chỉ của ${name}`,
      empty: {
        title: 'Lớp chưa có học viên',
        description: 'Học viên được thêm vào lớp sẽ hiện ở đây.',
      },
      noResults: {
        title: 'Không có học viên phù hợp',
        description: 'Thử từ khoá hoặc trạng thái khác.',
        clear: 'Xoá bộ lọc',
      },
    },
    notFound: {
      title: 'Không tìm thấy khoá học',
      description: 'Khoá học này không còn được gán cho lớp.',
    },
  },

  learnerProgress: {
    pageTitle: 'Tiến độ học viên',
    back: 'Học viên của lớp',
    eyebrow: 'Tiến độ học viên',
    joinedAt: (date: string) => `Tham gia ${date}`,
    lastLogin: (date: string) => `Đăng nhập gần nhất ${date}`,
    neverLoggedIn: 'Chưa đăng nhập',
    stats: {
      courses: 'Khoá học',
      completed: 'Hoàn thành',
      inProgress: 'Đang học',
      certificates: 'Chứng chỉ',
    },
    columns: {
      course: 'Khoá học',
      actions: 'Thao tác',
    },
    pathMeta: (completed: number, total: number) => `${completed}/${total} khoá hoàn thành`,
    otherCourses: 'Khoá học khác',
    lessonsDone: (done: number, total: number) => `${done}/${total} bài`,
    progressLabel: (title: string) => `Tiến độ khoá ${title}`,
    openReport: 'Báo cáo khoá học',
    openReportFor: (title: string) => `Báo cáo khoá học ${title}`,
    empty: {
      title: 'Lớp chưa có khoá học',
      description: 'Học viên sẽ thấy khoá học khi quản trị hệ thống gán cho lớp.',
    },
    notFound: {
      title: 'Không tìm thấy học viên',
      description: 'Người này không còn là thành viên của lớp.',
    },
  },
} as const;
