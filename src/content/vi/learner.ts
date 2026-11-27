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
    openToc: 'Mục lục',
    contentLabel: 'Nội dung bài học',
    pagerLabel: 'Chuyển bài học',
    previous: 'Bài trước',
    next: 'Bài tiếp theo',
    backToCourse: 'Về khoá học',
    playerPending: 'Trình phát nội dung sẽ có ở giai đoạn 2.',
    notFound: {
      title: 'Không tìm thấy bài học',
      description: 'Bài học không tồn tại trong khoá học này.',
    },
  },
} as const;
