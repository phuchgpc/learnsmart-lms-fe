/** Unit of a learning path's progress: "2/6 khoá hoàn thành". */
const COURSES_DONE = 'khoá học hoàn thành';

export const learner = {
  nav: {
    label: 'Điều hướng học viên',
    dashboard: 'Khoá học của tôi',
    profile: 'Hồ sơ',
    support: 'Hỗ trợ',
  },
  dashboard: {
    pageTitle: 'Lộ trình học của tôi',
    greeting: (name: string) => `Xin chào, ${name}`,
    allGroups: 'Tất cả lớp học',
    groupFilterLabel: 'Chọn lớp học',
    /** Hero facts: the number is bold, its unit regular (see HeroStats). */
    stats: {
      /** "2/6 khoá học đã hoàn thành": courses finished out of those assigned. */
      completedOf: (done: number, total: number) => ({
        value: `${done}/${total}`,
        label: 'khoá học đã hoàn thành',
      }),
    },
    resume: {
      eyebrow: 'Tiếp tục học',
      startEyebrow: 'Bắt đầu học',
      /** Small label over the course's own progress on the poster card. */
      progressLabel: 'Tiến độ khoá học',
      /** Under that percentage. */
      progressUnit: {started: 'hoàn thành', notStarted: 'chưa bắt đầu'},
    },
    /** The overall-progress card beside the poster card. */
    overview: {
      title: 'Tiến độ học tập',
      /** One is picked at random on each visit. */
      hints: [
        'Học đều mỗi ngày giúp bạn hoàn thành lộ trình dễ hơn!',
        'Mỗi ngày chỉ cần 15 phút, sau một tháng bạn sẽ thấy mình tiến bộ rõ rệt.',
        'Học xong một bài, hãy thử áp dụng ngay vào công việc — đó là cách nhớ lâu nhất.',
        'Chia khoá học thành từng bài nhỏ và đặt lịch cố định, việc học sẽ thành thói quen.',
        'Đừng ngại xem lại bài cũ: ôn lại đúng lúc giúp kiến thức ở lại lâu hơn.',
      ],
      allDone: 'Chúc mừng bạn đã hoàn thành tất cả khoá học! Thật tuyệt vời!',
      overall: 'tiến độ chung',
    },
    otherCourses: 'Khoá học khác',
    /** Overline of a topic's section of courses. */
    topicOverline: 'Chủ đề',
    empty: {
      title: 'Chưa có khoá học nào',
      description: 'Khi được giao khoá học, chúng sẽ xuất hiện ở đây.',
    },
  },
  path: {
    pageTitle: 'Lộ trình',
    /** The line above a learning path's title, naming the kind of page. */
    overline: 'Learning Path',
    open: 'Xem tất cả',
    progress: (done: number, total: number) => `${done}/${total} ${COURSES_DONE}`,
    stat: (done: number, total: number) => ({value: `${done}/${total}`, label: COURSES_DONE}),
    progressShort: (done: number, total: number) => `${done}/${total}`,
    notFound: {
      title: 'Không tìm thấy lộ trình',
      description: 'Lộ trình không tồn tại hoặc chưa được giao cho bạn.',
    },
  },
  course: {
    pageTitle: 'Khoá học',
    progressLabel: (title: string) => `Tiến độ khoá học ${title}`,
    /** Screen-reader prefix of the ring badge on course cards ("Tiến độ 45%"). */
    progressShort: 'Tiến độ',
    /** Screen-reader prefix of the duration badge ("Thời gian ước tính 45 phút"). */
    estimatedLabel: 'Thời gian ước tính',
    /** 45 → "45 phút", 90 → "1 giờ 30 phút", 120 → "2 giờ". */
    estimatedTime: (minutes: number) => {
      const hours = Math.floor(minutes / 60);
      const rest = minutes % 60;
      if (hours === 0) return `${rest} phút`;
      return rest === 0 ? `${hours} giờ` : `${hours} giờ ${rest} phút`;
    },
    modules: (count: number) => `${count} chương`,
    lessons: (count: number) => `${count} bài học`,
    kindCount: (count: number, kind: string) => `${count} ${kind.toLowerCase()}`,
    breadcrumbLabel: 'Đường dẫn',
    actions: {
      not_started: 'Bắt đầu học',
      in_progress: 'Tiếp tục học',
      completed: 'Xem lại',
    },
    outline: 'Nội dung khoá học',
    downloadCertificate: 'Tải chứng chỉ',
    moduleProgress: (done: number, total: number, optional = 0) =>
      total === 0
        ? `${optional} bài tùy chọn`
        : `${done}/${total} bài${optional ? ` · ${optional} tùy chọn` : ''}`,
    learningMode: {
      free: 'Học tự do',
      sequential: 'Học tuần tự',
    },
    learningModeHint: {
      free: 'Bạn có thể học các bài theo thứ tự tuỳ ý.',
      sequential: 'Hoàn thành các bài bắt buộc phía trước để mở bài tiếp theo.',
    },
    optionalBadge: 'Tùy chọn',
    optionalHint: 'Bài tùy chọn không tính vào tiến độ và chứng chỉ.',
    lockedHint: 'Hoàn thành các bài bắt buộc phía trước để mở bài này',
    lockedLabel: (title: string) => `${title} (đang khoá)`,
    groupSelectorLabel: 'Nhóm áp dụng',
    groupSelectorHint: 'Bạn thuộc nhiều nhóm; quy tắc học của mỗi nhóm có thể khác nhau.',
    certificatePending: 'Đang tạo chứng chỉ…',
    certificateFailed: 'Chứng chỉ chưa tạo được',
    /** Badge on a course taken in order. */
    sequential: 'Học theo thứ tự',
    notFound: {
      title: 'Không tìm thấy khoá học',
      description: 'Khoá học không tồn tại hoặc chưa được giao cho bạn.',
    },
  },
  lessonKinds: {
    video: 'Video',
    scorm: 'Bài tương tác',
    survey: 'Khảo sát',
  },
  lesson: {
    pageTitle: 'Bài học',
    tocLabel: 'Mục lục khoá học',
    tocHeading: 'Mục lục',
    showToc: 'Hiện mục lục',
    hideToc: 'Ẩn mục lục',
    resizeToc: 'Đổi độ rộng mục lục',
    contentLabel: 'Nội dung bài học',
    playerLabel: 'Trình phát bài học',
    fullscreen: 'Xem toàn màn hình',
    completedToast: 'Bạn đã hoàn thành bài học này.',
    courseCompletedToast: 'Chúc mừng! Bạn đã hoàn thành khoá học. Chứng chỉ đã sẵn sàng.',
    player: {
      loading: 'Đang tải bài học…',
      retry: 'Thử lại',
      loadError: {
        title: 'Không tải được bài học',
        description: 'Kiểm tra kết nối mạng rồi thử lại.',
      },
      videoLabel: (title: string) => `Video: ${title}`,
      controls: {
        label: 'Điều khiển video',
        surface: 'Phát hoặc tạm dừng video',
        play: 'Phát',
        pause: 'Tạm dừng',
        replay: 'Phát lại',
        back: 'Tua lại 10 giây',
        forward: 'Tua tới 10 giây',
        seek: 'Thanh tiến trình video',
        time: (current: string, total: string) => `${current} / ${total}`,
        mute: 'Tắt tiếng',
        unmute: 'Bật tiếng',
        volume: 'Âm lượng',
        fullscreen: 'Xem toàn màn hình',
        exitFullscreen: 'Thoát toàn màn hình',
      },
      videoProcessing: {
        title: 'Video đang được xử lý',
        description: 'Video sẽ xem được sau ít phút. Hãy quay lại sau.',
      },
      videoFailed: {
        title: 'Không phát được video này',
        description: 'Hãy báo quản trị viên khoá học.',
      },
      videoError: {
        title: 'Không tải được video',
        description: 'Kiểm tra kết nối mạng rồi thử lại.',
      },
      videoUnsupported: {
        title: 'Trình duyệt chưa phát được video này',
        description: 'Hãy dùng Chrome, Edge, Firefox hoặc Safari bản mới.',
      },
      scormFrameTitle: (title: string) => `Nội dung bài học: ${title}`,
      scormError: {
        title: 'Không mở được bài học',
        description: 'Phiên học có thể đã hết hạn. Hãy thử lại.',
      },
    },
    pagerLabel: 'Chuyển bài học',
    previous: 'Bài trước',
    next: 'Bài tiếp theo',
    backToCourse: 'Về khoá học',
    notFound: {
      title: 'Không tìm thấy bài học',
      description: 'Bài học không tồn tại trong khoá học này.',
    },
    locked: {
      title: 'Bài học chưa mở',
      description: 'Hoàn thành các bài bắt buộc phía trước để mở bài này.',
      openNext: 'Đến bài đang mở',
    },
    optionalBadge: 'Tùy chọn',
  },
  survey: {
    question: (index: number, total: number) => `Câu ${index}/${total}`,
    textPlaceholder: 'Nhập câu trả lời của bạn',
    submit: 'Gửi khảo sát',
    submittedTitle: 'Bạn đã gửi khảo sát',
    submittedAt: (date: string) =>
      `Gửi lúc ${date}. Một bản câu trả lời đã được gửi tới email của bạn.`,
    yourAnswers: 'Câu trả lời của bạn',
    noAnswer: 'Không trả lời',
    validation: {
      required: 'Vui lòng trả lời câu hỏi này.',
      chooseOne: 'Vui lòng chọn một đáp án.',
      chooseAny: 'Vui lòng chọn ít nhất một đáp án.',
      tooLong: (max: number) => `Tối đa ${max} ký tự.`,
    },
  },
  certificates: {
    listLabel: 'Danh sách chứng chỉ',
    issuedOn: (date: string) => `Cấp ngày ${date}`,
    completedOn: (date: string) => `Hoàn thành ngày ${date}`,
    status: {
      pending: 'Đang tạo',
      ready: 'Sẵn sàng',
      failed: 'Chưa tạo được',
    },
    pendingHint: 'Chứng chỉ đang được tạo, vui lòng quay lại sau ít phút.',
    notReady: 'Chứng chỉ chưa sẵn sàng. Vui lòng thử lại sau ít phút.',
    download: 'Tải PDF',
    downloadFor: (title: string) => `Tải chứng chỉ ${title}`,
    openCourse: 'Xem khoá học',
    filename: (title: string) => `Chứng chỉ - ${title}.pdf`,
    empty: {
      title: 'Hoàn thành khoá học để nhận chứng chỉ',
    },
  },
} as const;
