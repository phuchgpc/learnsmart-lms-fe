export const learner = {
  nav: {
    label: 'Điều hướng học viên',
    dashboard: 'Lộ trình học',
  },
  dashboard: {
    pageTitle: 'Lộ trình học của tôi',
    greeting: (name: string) => `Xin chào, ${name}`,
    allGroups: 'Tất cả',
    groupFilterLabel: 'Chọn nhóm',
    stats: {
      courses: (count: number) => `${count} khoá học`,
      completed: (count: number) => `${count} đã hoàn thành`,
      progress: (percent: number) => `Tiến độ chung ${percent}%`,
    },
    resume: {
      eyebrow: 'Tiếp tục học',
      startEyebrow: 'Bắt đầu học',
    },
    otherCourses: 'Khoá học khác',
    empty: {
      title: 'Chưa có khoá học nào',
      description: 'Khi được giao khoá học, chúng sẽ xuất hiện ở đây.',
    },
  },
  path: {
    pageTitle: 'Lộ trình',
    open: 'Xem lộ trình',
    progress: (done: number, total: number) => `${done}/${total} khoá hoàn thành`,
    step: (index: number) => `Bước ${index}`,
    notFound: {
      title: 'Không tìm thấy lộ trình',
      description: 'Lộ trình không tồn tại hoặc chưa được giao cho bạn.',
    },
  },
  course: {
    pageTitle: 'Khoá học',
    progressLabel: (title: string) => `Tiến độ khoá học ${title}`,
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
    moduleProgress: (done: number, total: number) => `${done}/${total} bài`,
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
    player: {
      loading: 'Đang tải bài học…',
      retry: 'Thử lại',
      loadError: {
        title: 'Không tải được bài học',
        description: 'Kiểm tra kết nối mạng rồi thử lại.',
      },
      videoLabel: (title: string) => `Video: ${title}`,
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
      surveyPending: {
        title: 'Khảo sát',
        description: 'Phần làm khảo sát sẽ có ở giai đoạn 3.',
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
  },
} as const;
