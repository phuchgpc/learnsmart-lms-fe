/** Survey results of a group (group admin). */
export const surveys = {
  pageTitle: 'Khảo sát',
  description:
    'Kết quả khảo sát trong các khoá học được gán cho nhóm. Chỉ tính thành viên hiện tại của nhóm.',
  count: (total: number) => `${total} khảo sát`,
  columns: {
    survey: 'Khảo sát',
    responses: 'Đã trả lời',
    actions: 'Thao tác',
  },
  responsesLabel: (title: string) => `Số học viên đã trả lời khảo sát ${title}`,
  open: 'Xem kết quả',
  openFor: (title: string) => `Xem kết quả khảo sát ${title}`,
  empty: {
    title: 'Chưa có khảo sát',
    description: 'Các khoá học được gán cho nhóm chưa có bài khảo sát nào.',
  },
  results: {
    pageTitle: 'Kết quả khảo sát',
    back: 'Danh sách khảo sát',
    eyebrow: 'Kết quả khảo sát',
    respondents: (count: number, total: number) => `${count}/${total} thành viên đã trả lời`,
    notAnonymous: 'Khảo sát không ẩn danh: câu trả lời tự luận hiện kèm tên người trả lời.',
    noResponses: {
      title: 'Chưa có câu trả lời',
      description: 'Kết quả tổng hợp hiện ở đây khi có học viên gửi khảo sát.',
    },
    notFound: {
      title: 'Không tìm thấy khảo sát',
      description: 'Bài khảo sát này không thuộc khoá học nào của nhóm.',
    },
  },
  question: {
    eyebrow: (index: number, total: number) => `Câu ${index}/${total}`,
    kinds: {
      text: 'Văn bản',
      single: 'Một lựa chọn',
      multi: 'Nhiều lựa chọn',
    },
    required: 'Bắt buộc',
    optional: 'Không bắt buộc',
    answered: (count: number, total: number) => `${count}/${total} người trả lời`,
    optionsLabel: (text: string) => `Kết quả: ${text}`,
    optionValue: (count: number, percent: number) => `${count} · ${percent}%`,
    multiNote: 'Mỗi người chọn được nhiều đáp án, nên tổng có thể vượt 100%.',
    showAnswers: 'Xem câu trả lời',
    hideAnswers: 'Ẩn câu trả lời',
    answersLabel: (text: string) => `Câu trả lời: ${text}`,
    noAnswers: 'Chưa có ai trả lời câu này.',
    submittedAt: (date: string) => `Gửi lúc ${date}`,
  },
} as const;
