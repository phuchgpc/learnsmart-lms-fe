/** Master admin: certificate template per course (proposed catalog API §7). */
export const certificates = {
  pageTitle: 'Mẫu chứng chỉ',
  description:
    'Mỗi khoá học có một mẫu chứng chỉ: ảnh nền cùng vị trí họ tên học viên và ngày hoàn thành. Khoá chưa có mẫu riêng dùng mẫu mặc định của hệ thống.',
  searchLabel: 'Tìm khoá học',
  searchPlaceholder: 'Tên khoá học',
  templateLabel: 'Loại mẫu',
  allTemplates: 'Mẫu riêng và mẫu mặc định',
  kinds: {custom: 'Mẫu riêng', default: 'Mẫu mặc định'},
  columns: {
    course: 'Khoá học',
    status: 'Trạng thái khoá học',
    template: 'Mẫu',
    issued: 'Chứng chỉ đã cấp',
    updatedAt: 'Cập nhật mẫu',
  },
  issuedCount: (count: number) => (count ? `${count} chứng chỉ` : 'Chưa cấp'),
  neverUpdated: 'Chưa có',
  empty: {
    title: 'Chưa có khoá học',
    description: 'Mẫu chứng chỉ gắn với khoá học. Tạo khoá học trước.',
  },
  noResults: {
    title: 'Không có khoá học phù hợp',
    description: 'Thử từ khoá hoặc loại mẫu khác.',
    clear: 'Xoá bộ lọc',
  },

  editor: {
    pageTitle: 'Soạn mẫu chứng chỉ',
    eyebrow: 'Mẫu chứng chỉ',
    back: 'Tất cả mẫu chứng chỉ',
    moreActions: 'Thao tác khác với mẫu chứng chỉ',
    updated: (date: string, name: string) => `Cập nhật ${date} bởi ${name}`,
    defaultNotice: {
      title: 'Khoá học đang dùng mẫu mặc định',
      description:
        'Tải ảnh nền lên để tạo mẫu riêng, rồi đặt vị trí họ tên, mã số nhân viên và ngày hoàn thành.',
    },
    issuedNotice: {
      title: (count: number) => `Đã cấp ${count} chứng chỉ của khoá học này`,
      description:
        'Chứng chỉ được dựng từ mẫu hiện tại mỗi khi học viên tải về, nên thay đổi áp dụng cả cho chứng chỉ đã cấp.',
    },
    previewTitle: 'Xem trước',
    previewHint:
      'Kéo họ tên, mã số nhân viên hoặc ngày trên chứng chỉ để đổi vị trí, hoặc dùng các thanh trượt.',
    previewLabel: (course: string) => `Xem trước chứng chỉ của khoá ${course}`,
    sampleName: 'Nguyễn Thị Phương Thảo',
    sampleEmployeeCode: 'NV-0012',
    settingsTitle: 'Thiết lập mẫu',
    backgroundTitle: 'Ảnh nền',
    backgroundFilename: 'Ảnh nền chứng chỉ.png',
    background: 'Ảnh nền mới',
    backgroundHint:
      'PNG hoặc JPEG khổ A4 (ngang hoặc dọc), cạnh dài từ 1600 px, tối đa 10 MB. Chừa chỗ trống cho họ tên và ngày.',
    downloadBackground: 'Tải ảnh nền hiện tại',
    backgroundErrors: {
      type: 'Chỉ nhận ảnh PNG hoặc JPEG.',
      size: 'Ảnh vượt quá 10 MB.',
      ratio: 'Ảnh cần đúng tỉ lệ khổ A4 (1 : 1,414), ngang hoặc dọc.',
      resolution: 'Ảnh quá nhỏ để in: cạnh dài cần từ 1600 px.',
      unreadable: 'Không đọc được ảnh.',
    },
    fields: {
      learner_name: 'Họ tên học viên',
      employee_code: 'Mã số nhân viên',
      completion_date: 'Ngày hoàn thành',
    },
    fieldHints: {
      learner_name: 'Tên dài được tự thu nhỏ cho vừa trang.',
      employee_code: 'Chỉ in cho học viên có mã; học viên không có mã thì chứng chỉ bỏ dòng này.',
      completion_date: 'Ngày học viên hoàn thành bài học cuối cùng.',
    },
    isShown: 'In lên chứng chỉ',
    prefix: 'Chữ đứng trước mã',
    prefixHint: 'Ví dụ "Mã nhân viên: ". Để trống nếu chỉ in mã.',
    prefixTooLong: (max: number) => `Tối đa ${max} ký tự.`,
    percent: (value: string) => `${value}%`,
    x: 'Vị trí ngang',
    y: 'Vị trí dọc',
    fontSize: 'Cỡ chữ',
    fontSizeUnit: 'pt',
    isBold: 'Chữ đậm',
    align: 'Căn chữ',
    aligns: {left: 'Căn trái', center: 'Căn giữa', right: 'Căn phải'},
    color: 'Màu chữ',
    colors: {dark: 'Đen', light: 'Trắng', brand: 'Cam'},
    dateFormat: 'Định dạng ngày',
    dateFormats: {numeric: 'Dạng số', long: 'Dạng chữ'},
    save: 'Lưu mẫu',
    discard: 'Bỏ thay đổi',
    saved: 'Đã lưu mẫu chứng chỉ.',
    previewPdf: 'Xem PDF mẫu',
    previewPdfDirty: 'Lưu thay đổi trước khi xem PDF.',
    pdfFilename: (course: string) => `Mẫu chứng chỉ - ${course}.pdf`,
    reset: 'Về mẫu mặc định',
    notFound: {
      title: 'Không tìm thấy khoá học',
      description: 'Khoá học không tồn tại hoặc đã bị xoá.',
    },
  },

  confirmReset: {
    title: 'Về mẫu mặc định?',
    description:
      'Ảnh nền và vị trí đã đặt sẽ bị xoá. Chứng chỉ của khoá học, kể cả chứng chỉ đã cấp, sẽ dùng mẫu mặc định khi tải về.',
    action: 'Về mẫu mặc định',
    done: 'Khoá học đã về mẫu mặc định.',
  },

  /** Printed on the certificate. */
  date: {
    long: (day: number, month: number, year: number) => `Ngày ${day} tháng ${month} năm ${year}`,
  },
} as const;
