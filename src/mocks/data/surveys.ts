import type {SurveyQuestion} from '@/features/learner/model/types';

/** Survey lessons of the mock catalogue (text, single- and multiple-choice questions). */

type SurveyDefinition = {description: string; questions: SurveyQuestion[]};

const options = (prefix: string, labels: string[]) =>
  labels.map((label, index) => ({id: `${prefix}-${index + 1}`, label}));

const text = (
  id: string,
  prompt: string,
  isRequired: boolean,
  maxLength = 1000,
): SurveyQuestion => ({
  id,
  kind: 'text',
  prompt,
  is_required: isRequired,
  options: [],
  max_length: maxLength,
});

const choice = (
  id: string,
  kind: 'single' | 'multiple',
  prompt: string,
  isRequired: boolean,
  labels: string[],
): SurveyQuestion => ({
  id,
  kind,
  prompt,
  is_required: isRequired,
  options: options(id, labels),
  max_length: null,
});

export const SURVEY_VOC: SurveyDefinition = {
  description:
    'Cho chúng tôi biết đội của bạn đang lắng nghe khách hàng thế nào. Không có đáp án đúng sai.',
  questions: [
    choice(
      'voc-metric',
      'single',
      'Đội của bạn đang đo trải nghiệm khách hàng bằng chỉ số nào?',
      true,
      ['NPS', 'CSAT', 'CES', 'Chưa đo chỉ số nào'],
    ),
    choice('voc-channels', 'multiple', 'Bạn thu thập phản hồi qua những kênh nào?', true, [
      'Khảo sát sau giao dịch',
      'Tổng đài / hotline',
      'Mạng xã hội',
      'Đánh giá trên ứng dụng',
      'Phỏng vấn trực tiếp',
    ]),
    text('voc-next', 'Một thay đổi bạn muốn thử trong quý tới?', false),
  ],
};

export const SURVEY_COMPLAINTS: SurveyDefinition = {
  description: 'Đánh giá của bạn giúp chúng tôi làm khoá học tốt hơn.',
  questions: [
    choice('cpl-rating', 'single', 'Bạn đánh giá khoá học thế nào?', true, [
      'Rất hữu ích',
      'Hữu ích',
      'Bình thường',
      'Chưa hữu ích',
    ]),
    choice('cpl-apply', 'multiple', 'Phần nào bạn sẽ áp dụng ngay?', false, [
      'Mô hình HEARD',
      'Xin lỗi đúng cách',
      'Biến phàn nàn thành cơ hội',
    ]),
    text('cpl-story', 'Kể lại một tình huống phàn nàn gần đây và cách bạn sẽ xử lý lại.', true),
  ],
};

export const SURVEY_STANDARDS: SurveyDefinition = {
  description: 'Ôn lại các cam kết phục vụ bắt buộc trước khi bắt đầu ca làm việc.',
  questions: [
    choice('std-greeting', 'single', 'Khách bước vào, bạn cần chào trong vòng bao lâu?', true, [
      '10 giây',
      '30 giây',
      '1 phút',
    ]),
    choice('std-dress', 'multiple', 'Những điều nào thuộc quy chuẩn trang phục?', true, [
      'Đồng phục sạch, phẳng',
      'Đeo thẻ tên',
      'Giày thể thao',
      'Tóc gọn gàng',
    ]),
    text('std-feedback', 'Bạn có góp ý gì cho bộ quy chuẩn?', false, 500),
  ],
};
