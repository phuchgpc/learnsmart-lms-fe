/** Group admin dashboard and reports. */

const ofLearners = (count: number, total: number) => `${count}/${total} học viên`;

const learnerSearch = {
  searchLabel: 'Tìm học viên',
  searchPlaceholder: 'Tên hoặc email',
};

export const reports = {
  fraction: (count: number, total: number) => `${count}/${total}`,
  /** Short facts on one line: "Lớp A · 22 học viên". */
  meta: (...parts: string[]) => parts.join(' · '),
  numbered: (index: number, text: string) => `${index}. ${text}`,
  scopeNote:
    'Số liệu tính trên học viên hiện tại của nhóm: thành viên chưa bị khoá, không gồm quản lý nhóm.',

  dashboard: {
    pageTitle: 'Dashboard',
    description: 'Tiến độ học tập trong các nhóm bạn quản lý.',
    groupFilterLabel: 'Nhóm',
    allGroups: 'Tất cả nhóm',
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
      description: 'Mỗi dòng là một khoá học của một nhóm.',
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
        description: 'Quản trị hệ thống chưa gán khoá học cho nhóm của bạn.',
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
        description: 'Các khoá học của nhóm chưa có bài khảo sát nào.',
      },
    },
  },

  courseReport: {
    pageTitle: 'Báo cáo khoá học',
    back: 'Khoá học của nhóm',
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
      noCertificate: 'Chưa có',
      empty: {
        title: 'Nhóm chưa có học viên',
        description: 'Học viên được thêm vào nhóm sẽ hiện ở đây.',
      },
      noResults: {
        title: 'Không có học viên phù hợp',
        description: 'Thử từ khoá hoặc trạng thái khác.',
        clear: 'Xoá bộ lọc',
      },
    },
    notFound: {
      title: 'Không tìm thấy khoá học',
      description: 'Khoá học này không còn được gán cho nhóm.',
    },
  },

  learnerProgress: {
    pageTitle: 'Tiến độ học viên',
    back: 'Học viên của nhóm',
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
      title: 'Nhóm chưa có khoá học',
      description: 'Học viên sẽ thấy khoá học khi quản trị hệ thống gán cho nhóm.',
    },
    notFound: {
      title: 'Không tìm thấy học viên',
      description: 'Người này không còn là thành viên của nhóm.',
    },
  },

  surveyResults: {
    pageTitle: 'Kết quả khảo sát',
    back: 'Báo cáo khoá học',
    eyebrow: 'Kết quả khảo sát',
    respondents: (count: number, total: number) => `${count}/${total} học viên đã trả lời`,
    export: 'Xuất CSV',
    exportFilename: (title: string) => `Khảo sát - ${title}.csv`,
    views: {
      label: 'Chế độ xem kết quả',
      summary: 'Tổng hợp',
      responses: 'Từng câu trả lời',
    },
    question: {
      eyebrow: (index: number, total: number) => `Câu ${index}/${total}`,
      kinds: {
        text: 'Văn bản',
        single: 'Một lựa chọn',
        multiple: 'Nhiều lựa chọn',
      },
      required: 'Bắt buộc',
      optional: 'Không bắt buộc',
      answered: (count: number, total: number) => `${count}/${total} người trả lời`,
      optionsLabel: (prompt: string) => `Kết quả: ${prompt}`,
      optionValue: (count: number, share: string) => `${count} · ${share}`,
      multipleNote: 'Mỗi người chọn được nhiều đáp án, nên tổng có thể vượt 100%.',
      latestTexts: 'Câu trả lời gần đây',
      noTexts: 'Chưa có ai trả lời câu này.',
      seeAll: 'Xem tất cả câu trả lời',
    },
    responses: {
      ...learnerSearch,
      listLabel: 'Câu trả lời của học viên',
      submittedAt: (date: string) => `Gửi lúc ${date}`,
      noAnswer: 'Không trả lời',
      empty: {
        title: 'Chưa có câu trả lời',
        description: 'Câu trả lời hiện ở đây khi học viên gửi khảo sát.',
      },
      noResults: {
        title: 'Không có câu trả lời phù hợp',
        description: 'Thử tên hoặc email khác.',
        clear: 'Xoá tìm kiếm',
      },
    },
    noResponses: {
      title: 'Chưa có câu trả lời',
      description: 'Kết quả tổng hợp hiện ở đây khi có học viên gửi khảo sát.',
    },
    notFound: {
      title: 'Không tìm thấy khảo sát',
      description: 'Bài khảo sát này không thuộc khoá học nào của nhóm.',
    },
  },
} as const;
