import {courseProgress, generatedActivity} from './activity';
import {coverImage, thumbnailImage, type DemoImage} from './images';
import {SURVEY_COMPLAINTS, SURVEY_STANDARDS, SURVEY_VOC} from './surveys';
import type {VideoAssetState} from '@/features/admin-catalog/model/types';
import type {LessonKind} from '@/features/learner/model/types';
import type {
  CourseRecord,
  GroupRecord,
  LessonProgressRecord,
  LessonRecord,
  LibraryRecord,
  MembershipRecord,
  MockDatabase,
  ScormPackageRecord,
  UserRecord,
  VideoRecord,
} from './records';

/**
 * Seed data — mirrors the backend's `make seed` accounts (integration doc §3.5) so the same
 * credentials work against the mock and a local backend. Password: Passw0rd!dev.
 */
export const MOCK_PASSWORD = 'Passw0rd!dev';

export const SEED_ACCOUNTS = [
  {email: 'groupadmin@example.com', note: 'Group admin của Lớp A và Lớp B (cũng là học viên)'},
  {email: 'an.nguyen@example.com', note: 'Học viên — Lớp A'},
  {email: 'binh.tran@example.com', note: 'Học viên — Lớp A và Lớp B'},
  {email: 'chi.le@example.com', note: 'Học viên bị khoá ở Lớp A'},
  {email: 'dung.pham@example.com', note: 'Chưa đặt mật khẩu (pending) — thử lời mời'},
  {email: 'master@example.com', note: 'Master admin — quản lý staff và phân quyền'},
  {email: 'trang.dang@example.com', note: 'Staff — quản lý 2 khoá học'},
  {email: 'admin@example.com', note: 'Super admin (chỉ Django Admin, không dùng SPA)'},
] as const;

const CREATED = '2026-11-20T03:00:00Z';

function user(
  id: string,
  email: string,
  fullName: string,
  extra: Partial<UserRecord> = {},
): UserRecord {
  return {
    id,
    email,
    full_name: fullName,
    password: MOCK_PASSWORD,
    is_active: true,
    is_staff: false,
    avatar_url: null,
    created_at: CREATED,
    last_login: null,
    ...extra,
  };
}

/* Extra learners so lists have something to page through. ------------------ */

const FAMILY = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Phan', 'Vũ', 'Đặng', 'Bùi', 'Đỗ', 'Ngô'];
const MIDDLE = ['Văn', 'Thị', 'Minh', 'Ngọc', 'Hữu', 'Thanh', 'Quốc', 'Thu'];
const GIVEN = [
  'Anh',
  'Bảo',
  'Cường',
  'Duy',
  'Giang',
  'Hà',
  'Hải',
  'Hiếu',
  'Hoa',
  'Hùng',
  'Khánh',
  'Lan',
  'Linh',
  'Long',
  'Mai',
  'Nam',
  'Nga',
  'Phúc',
  'Quân',
  'Quỳnh',
  'Sơn',
  'Tâm',
];

function ascii(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

const generatedLearners: UserRecord[] = GIVEN.map((given, index) => {
  const family = FAMILY[index % FAMILY.length] as string;
  const middle = MIDDLE[(index * 3) % MIDDLE.length] as string;
  const day = String(1 + (index % 20)).padStart(2, '0');
  return user(
    `u-learner-${String(index + 1).padStart(2, '0')}`,
    `${ascii(given)}.${ascii(family)}${index + 1}@example.com`,
    `${family} ${middle} ${given}`,
    {
      created_at: `2026-10-${day}T02:00:00Z`,
      password: index % 7 === 3 ? null : MOCK_PASSWORD,
      last_login: index % 4 === 0 ? null : `2026-11-${day}T09:30:00Z`,
    },
  );
});

/* People -------------------------------------------------------------------- */

const users: UserRecord[] = [
  user('u-admin', 'admin@example.com', 'Super Admin', {is_staff: true}),
  user('u-groupadmin', 'groupadmin@example.com', 'Trần Văn Quản Lý', {
    last_login: '2026-11-25T01:00:00Z',
  }),
  user('u-an', 'an.nguyen@example.com', 'Nguyễn Văn An', {last_login: '2026-11-24T02:10:00Z'}),
  user('u-binh', 'binh.tran@example.com', 'Trần Thị Bình', {last_login: '2026-11-23T08:00:00Z'}),
  user('u-chi', 'chi.le@example.com', 'Lê Minh Chi'),
  user('u-dung', 'dung.pham@example.com', 'Phạm Quốc Dũng', {password: null}),
  // Staff and master admin (proposed staff API)
  user('u-master', 'master@example.com', 'Vũ Thanh Tùng', {
    is_master_admin: true,
    last_login: '2026-11-29T01:30:00Z',
  }),
  user('u-trang', 'trang.dang@example.com', 'Đặng Thu Trang', {
    created_at: '2026-10-02T02:00:00Z',
    last_login: '2026-11-28T07:45:00Z',
  }),
  user('u-ha', 'ha.do@example.com', 'Đỗ Ngọc Hà', {
    created_at: '2026-11-26T03:00:00Z',
    password: null,
  }),
  user('u-huy', 'huy.bui@example.com', 'Bùi Quốc Huy', {
    created_at: '2026-10-10T02:00:00Z',
    last_login: '2026-11-12T02:20:00Z',
    is_active: false,
  }),
  ...generatedLearners,
];

const groups: GroupRecord[] = [
  {
    id: 'g-lop-a',
    name: 'Lớp A',
    description: 'Đội chăm sóc khách hàng tuyến đầu — khoá tháng 11.',
    cover_url: coverImage('team-cheering'),
    seat_limit: 40,
    admin_id: 'u-groupadmin',
    created_at: '2026-10-01T02:00:00Z',
  },
  {
    id: 'g-lop-b',
    name: 'Lớp B',
    description: 'Trưởng nhóm và giám sát chăm sóc khách hàng.',
    cover_url: coverImage('team-portrait'),
    seat_limit: 5,
    admin_id: 'u-groupadmin',
    created_at: '2026-10-05T02:00:00Z',
  },
];

function member(
  groupId: string,
  userId: string,
  blocked = false,
  joinedAt = CREATED,
): MembershipRecord {
  return {group_id: groupId, user_id: userId, blocked, joined_at: joinedAt};
}

const memberships: MembershipRecord[] = [
  member('g-lop-a', 'u-groupadmin', false, '2026-10-01T02:00:00Z'),
  member('g-lop-b', 'u-groupadmin', false, '2026-10-05T02:00:00Z'),
  member('g-lop-a', 'u-an'),
  member('g-lop-a', 'u-binh'),
  member('g-lop-b', 'u-binh'),
  member('g-lop-a', 'u-chi', true),
  member('g-lop-b', 'u-dung'),
  ...generatedLearners.map((learner, index) =>
    member('g-lop-a', learner.id, index % 9 === 5, learner.created_at),
  ),
];

/* Courses ------------------------------------------------------------------- */

type LessonSeed = [
  title: string,
  kind: LessonKind,
  options?: {videoState?: VideoAssetState; survey?: LessonRecord['survey']; isEmpty?: boolean},
];

/** Every mock video plays one demo HLS stream (480p + 720p, public/mock/media). */
export const DEMO_VIDEO = {
  duration_seconds: 21,
  playlist_url: '/mock/media/cx-intro/master.m3u8',
  poster_url: '/mock/media/cx-intro/poster.webp',
};

/** Every SCORM lesson runs one demo package (public/mock/scorm), which speaks 1.2 and 2004. */
export const DEMO_SCORM_ENTRY = '/mock/scorm/cx-demo/index.html';

/** Who uploaded a course's files, and when. */
interface Uploader {
  by: string;
  at: string;
}
const UPLOADED: Uploader = {by: 'u-trang', at: '2026-10-20T03:00:00Z'};
const videos: VideoRecord[] = [];
const scormPackages: ScormPackageRecord[] = [];

/** Kebab file name for a seed upload ("Mô hình HEARD" → "mo-hinh-heard"). */
const fileName = (title: string, extension: string) =>
  `${ascii(title)
    .replace(/[^a-z0-9]+/gi, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase()}.${extension}`;

/**
 * Content of a lesson: its upload goes to `videos` / `scormPackages`. SCORM versions alternate
 * (1st lesson of a module 1.2, 2nd 2004…).
 */
function lessonContent(
  lessonId: string,
  title: string,
  kind: LessonKind,
  lessonIndex: number,
  options: LessonSeed[2],
  upload: Uploader,
): Pick<LessonRecord, 'video_id' | 'scorm_package_id' | 'survey'> {
  if (options?.isEmpty) return kind === 'survey' ? {survey: {description: '', questions: []}} : {};
  if (kind === 'video') {
    const state = options?.videoState ?? 'ready';
    videos.push({
      id: `v-${lessonId}`,
      original_name: fileName(title, 'mp4'),
      size_bytes: 48_000_000 + lessonIndex * 7_340_032,
      state,
      ...DEMO_VIDEO,
      error: state === 'failed' ? 'Không đọc được luồng video trong tệp.' : null,
      uploaded_by: upload.by,
      created_at: upload.at,
    });
    return {video_id: `v-${lessonId}`};
  }
  if (kind === 'scorm') {
    scormPackages.push({
      id: `s-${lessonId}`,
      original_name: fileName(title, 'zip'),
      size_bytes: 12_000_000 + lessonIndex * 3_145_728,
      state: 'ready',
      version: lessonIndex % 2 === 0 ? '1.2' : '2004',
      entry_url: DEMO_SCORM_ENTRY,
      error: null,
      uploaded_by: upload.by,
      created_at: upload.at,
    });
    return {scorm_package_id: `s-${lessonId}`};
  }
  return {survey: options?.survey};
}

function course(
  id: string,
  title: string,
  description: string,
  image: DemoImage,
  modules: [title: string, lessons: LessonSeed[]][],
  {isDraft = false, upload = UPLOADED}: {isDraft?: boolean; upload?: Uploader} = {},
): CourseRecord {
  return {
    id,
    title,
    description,
    thumbnail_url: thumbnailImage(image),
    published_at: isDraft ? null : '2026-11-01T02:00:00Z',
    created_at: '2026-10-15T02:00:00Z',
    updated_at: isDraft ? '2026-11-27T04:00:00Z' : '2026-11-01T02:00:00Z',
    modules: modules.map(([moduleTitle, lessons], moduleIndex) => ({
      id: `${id}-m${moduleIndex + 1}`,
      title: moduleTitle,
      order: moduleIndex + 1,
      lessons: lessons.map(([lessonTitle, kind, options], lessonIndex) => {
        const lessonId = `${id}-m${moduleIndex + 1}-l${lessonIndex + 1}`;
        return {
          id: lessonId,
          title: lessonTitle,
          kind,
          order: lessonIndex + 1,
          ...lessonContent(lessonId, lessonTitle, kind, lessonIndex, options, upload),
        };
      }),
    })),
  };
}

/**
 * Customer experience (CX) catalogue. Lớp A (frontline) gets 9 lessons, Lớp B (team leads)
 * 10 — an average learner works through 8–10 lessons. Three courses are not assigned to any
 * group (only visible in a path once a group gets them).
 */
const courses: CourseRecord[] = [
  course(
    'c-cx-101',
    'Trải nghiệm khách hàng là gì?',
    'Hiểu khách hàng ghi nhớ điều gì sau mỗi lần tương tác và vì sao trải nghiệm quyết định lòng trung thành.',
    'team-planning',
    [
      [
        'Chương 1: Nền tảng',
        [
          ['Khách hàng nhớ gì sau mỗi lần tương tác', 'video'],
          ['Ba tầng của trải nghiệm: thành công, dễ dàng, cảm xúc', 'video'],
          ['Tình huống: một ngày của khách hàng', 'scorm'],
        ],
      ],
    ],
  ),
  course(
    'c-cx-journey',
    'Bản đồ hành trình khách hàng',
    'Vẽ hành trình từ lúc khách hàng biết đến thương hiệu tới khi quay lại, tìm ra điểm chạm và điểm đau.',
    'office-meeting',
    [
      [
        'Chương 1: Điểm chạm',
        [
          ['Điểm chạm và khoảnh khắc sự thật', 'video'],
          ['Vẽ hành trình đầu tiên', 'scorm'],
        ],
      ],
      [
        'Chương 2: Điểm đau',
        [
          ['Tìm và xếp hạng điểm đau', 'video'],
          ['Bài tập: hành trình mua hàng online', 'scorm'],
        ],
      ],
    ],
    {upload: {by: 'u-huy', at: '2026-10-12T03:00:00Z'}},
  ),
  course(
    'c-cx-voc',
    'Lắng nghe tiếng nói khách hàng (VoC)',
    'Thu thập, đọc hiểu và hành động dựa trên phản hồi: NPS, CSAT và CES.',
    'hands-together',
    [
      [
        'Chương 1: Đo lường',
        [
          ['Các kênh thu thập phản hồi', 'video'],
          ['NPS, CSAT và CES khác nhau thế nào', 'video'],
          ['Khảo sát: chỉ số nào phù hợp với đội của bạn?', 'survey', {survey: SURVEY_VOC}],
        ],
      ],
    ],
  ),
  course(
    'c-cx-empathy',
    'Giao tiếp đồng cảm',
    'Lắng nghe để hiểu và dùng ngôn ngữ tích cực trong mọi cuộc trò chuyện.',
    'team-portrait',
    [
      [
        'Chương 1: Đồng cảm',
        [
          ['Lắng nghe để hiểu, không để trả lời', 'video'],
          ['Ngôn ngữ tích cực', 'video'],
          ['Luyện tập hội thoại', 'scorm'],
        ],
      ],
    ],
  ),
  course(
    'c-cx-complaints',
    'Xử lý phàn nàn và khách hàng khó tính',
    'Giữ bình tĩnh, giải quyết đúng vấn đề và biến lời phàn nàn thành cơ hội.',
    'customer-consultation',
    [
      [
        'Chương 1: Tiếp nhận',
        [
          ['Mô hình HEARD: nghe, đồng cảm, xin lỗi', 'video'],
          ['Mô phỏng: khách hàng đang giận', 'scorm'],
        ],
      ],
      [
        'Chương 2: Giải quyết',
        [
          ['Biến phàn nàn thành cơ hội', 'video'],
          ['Đánh giá cuối khoá', 'survey', {survey: SURVEY_COMPLAINTS}],
        ],
      ],
    ],
  ),
  course(
    'c-cx-omnichannel',
    'Chăm sóc khách hàng đa kênh',
    'Phục vụ nhất quán qua điện thoại, chat, email và mạng xã hội.',
    'team-celebration',
    [
      [
        'Chương 1: Các kênh',
        [
          ['Điện thoại, chat và mạng xã hội', 'video'],
          ['Viết phản hồi qua chat', 'scorm'],
          ['Chuẩn thời gian phản hồi', 'video'],
        ],
      ],
    ],
  ),
  course(
    'c-cx-measure',
    'Đo lường và cải tiến trải nghiệm',
    'Xây dashboard CX, tìm nguyên nhân gốc và khép vòng phản hồi với khách hàng.',
    'manager-presentation',
    [
      [
        'Chương 1: Dữ liệu',
        [
          ['Dashboard CX cho trưởng nhóm', 'video'],
          ['Phân tích nguyên nhân gốc', 'scorm'],
          // Still encoding: shows the "processing" state.
          ['Khép vòng phản hồi (closed-loop)', 'video', {videoState: 'processing'}],
        ],
      ],
    ],
  ),
  course(
    'c-cx-culture',
    'Văn hoá lấy khách hàng làm trung tâm',
    'Vai trò của người quản lý trong việc huấn luyện và truyền cảm hứng cho đội ngũ.',
    'team-cheering',
    [
      [
        'Chương 1: Dẫn dắt',
        [
          ['Người quản lý tạo nên văn hoá', 'video'],
          ['Huấn luyện đội ngũ hằng tuần', 'scorm'],
        ],
      ],
    ],
  ),
  course(
    'c-cx-standards',
    'Bộ quy chuẩn phục vụ khách hàng',
    'Những cam kết phục vụ bắt buộc với mọi nhân viên tiếp xúc khách hàng.',
    'team-fist-bump',
    [
      [
        'Quy chuẩn',
        [
          ['Lời chào, trang phục và thái độ', 'video'],
          ['Kiểm tra hiểu biết quy chuẩn', 'survey', {survey: SURVEY_STANDARDS}],
        ],
      ],
    ],
    {upload: {by: 'u-master', at: '2026-10-16T03:00:00Z'}},
  ),
  // Draft being written by trang.dang: not ready to publish (failed video, empty survey).
  course(
    'c-cx-welcome',
    'Đón tiếp khách hàng lần đầu',
    'Tạo ấn tượng tốt trong 5 phút đầu: chào hỏi, tìm hiểu nhu cầu và giới thiệu dịch vụ.',
    'customer-consultation',
    [
      [
        'Chương 1: Ấn tượng đầu tiên',
        [
          ['Năm phút đầu tiên quyết định tất cả', 'video'],
          ['Đặt câu hỏi mở để hiểu nhu cầu', 'video', {videoState: 'failed'}],
          ['Mô phỏng: khách hàng ghé quầy lần đầu', 'scorm'],
        ],
      ],
      ['Chương 2: Ghi nhận', [['Khảo sát sau buổi đón tiếp', 'survey', {isEmpty: true}]]],
    ],
    {isDraft: true, upload: {by: 'u-trang', at: '2026-11-27T03:00:00Z'}},
  ),
];

/**
 * Resource library (item 22): uploads no lesson uses (yet) — a replaced cut, files waiting for
 * a course, and two that failed.
 */
videos.push(
  {
    id: 'v-lib-heard-old',
    original_name: 'mo-hinh-heard-ban-cu.mp4',
    size_bytes: 51_200_000,
    state: 'ready',
    ...DEMO_VIDEO,
    error: null,
    uploaded_by: 'u-trang',
    created_at: '2026-10-18T03:00:00Z',
  },
  {
    id: 'v-lib-ceo-message',
    original_name: 'thong-diep-tu-tong-giam-doc.mp4',
    size_bytes: 86_000_000,
    state: 'ready',
    ...DEMO_VIDEO,
    error: null,
    uploaded_by: 'u-master',
    created_at: '2026-11-28T02:00:00Z',
  },
  {
    id: 'v-lib-roleplay-raw',
    original_name: 'dong-vai-goi-dien-ban-tho.mp4',
    size_bytes: 132_000_000,
    state: 'failed',
    ...DEMO_VIDEO,
    error: 'Tệp video bị hỏng, không đọc được từ phút 02:14.',
    uploaded_by: 'u-trang',
    created_at: '2026-11-26T08:00:00Z',
  },
);
scormPackages.push(
  {
    id: 's-lib-standards-quiz',
    original_name: 'kiem-tra-nhanh-quy-chuan.zip',
    size_bytes: 9_400_000,
    state: 'ready',
    version: '2004',
    entry_url: DEMO_SCORM_ENTRY,
    error: null,
    uploaded_by: 'u-master',
    created_at: '2026-11-24T03:00:00Z',
  },
  {
    id: 's-lib-full-course',
    original_name: 'bo-bai-tap-day-du.zip',
    size_bytes: 41_000_000,
    state: 'invalid',
    version: null,
    entry_url: DEMO_SCORM_ENTRY,
    error: 'Gói có nhiều SCO. Hệ thống chỉ hỗ trợ gói một SCO.',
    uploaded_by: 'u-trang',
    created_at: '2026-11-25T04:00:00Z',
  },
);

/** Hand-picked progress of a named account in one course, last active at `at`. */
function progress(
  userId: string,
  courseId: string,
  percent: number,
  at: string,
): LessonProgressRecord[] {
  const target = courses.find(c => c.id === courseId);
  return target ? courseProgress(target, userId, percent, at) : [];
}

/** Generated learners of Lớp A work through Lớp A's courses. */
const LOP_A_COURSES = ['c-cx-101', 'c-cx-complaints', 'c-cx-standards'];
const generated = generatedActivity(
  generatedLearners,
  courses.filter(c => LOP_A_COURSES.includes(c.id)),
);

/* Library ------------------------------------------------------------------- */

function file(
  id: string,
  groupId: string,
  name: string,
  contentType: string,
  size: number,
  uploadedBy: string,
  createdAt: string,
): LibraryRecord {
  return {
    id,
    group_id: groupId,
    original_name: name,
    content_type: contentType,
    size_bytes: size,
    uploaded_by: uploadedBy,
    created_at: createdAt,
    state: 'ready',
  };
}

/* Database ------------------------------------------------------------------- */

export function createSeed(): MockDatabase {
  return {
    users: structuredClone(users),
    groups: structuredClone(groups),
    memberships: structuredClone(memberships),
    topics: [
      {id: 't-required', group_id: 'g-lop-a', name: 'Bắt buộc'},
      {id: 't-service-skills', group_id: 'g-lop-a', name: 'Kỹ năng phục vụ'},
      {id: 't-leadership', group_id: 'g-lop-b', name: 'Quản lý'},
    ],
    courses: structuredClone(courses),
    videos: structuredClone(videos),
    scormPackages: structuredClone(scormPackages),
    assignments: [
      // Lớp A — frontline: 3 + 4 + 2 = 9 lessons
      {
        group_id: 'g-lop-a',
        course_id: 'c-cx-101',
        assigned_at: '2026-11-02T02:00:00Z',
        topic_ids: ['t-required'],
      },
      {
        group_id: 'g-lop-a',
        course_id: 'c-cx-complaints',
        assigned_at: '2026-11-03T02:00:00Z',
        topic_ids: ['t-service-skills'],
      },
      {
        group_id: 'g-lop-a',
        course_id: 'c-cx-standards',
        assigned_at: '2026-11-03T02:00:00Z',
        topic_ids: ['t-required'],
      },
      // Lớp B — team leads: 4 + 3 + 3 = 10 lessons
      {
        group_id: 'g-lop-b',
        course_id: 'c-cx-journey',
        assigned_at: '2026-11-06T02:00:00Z',
        topic_ids: [],
      },
      {
        group_id: 'g-lop-b',
        course_id: 'c-cx-voc',
        assigned_at: '2026-11-06T02:00:00Z',
        topic_ids: ['t-leadership'],
      },
      {
        group_id: 'g-lop-b',
        course_id: 'c-cx-measure',
        assigned_at: '2026-11-07T02:00:00Z',
        topic_ids: ['t-leadership'],
      },
    ],
    learningPaths: [
      {
        id: 'lp-cx-foundation',
        title: 'Nền tảng Trải nghiệm khách hàng',
        description: 'Hiểu khách hàng nghĩ gì, cảm thấy gì ở từng điểm chạm.',
        cover_url: coverImage('team-celebration'),
        course_ids: ['c-cx-101', 'c-cx-journey', 'c-cx-voc'],
        updated_at: '2026-11-01T02:00:00Z',
      },
      {
        id: 'lp-cx-service',
        title: 'Dịch vụ xuất sắc tại điểm chạm',
        description: 'Kỹ năng phục vụ cho nhân viên tiếp xúc khách hàng mỗi ngày.',
        cover_url: coverImage('team-planning'),
        course_ids: ['c-cx-empathy', 'c-cx-complaints', 'c-cx-omnichannel'],
        updated_at: '2026-11-01T02:00:00Z',
      },
      {
        id: 'lp-cx-lead',
        title: 'Dẫn dắt trải nghiệm khách hàng',
        description: 'Dành cho trưởng nhóm: đo lường, cải tiến và xây dựng văn hoá.',
        cover_url: coverImage('team-portrait'),
        course_ids: ['c-cx-measure', 'c-cx-culture'],
        updated_at: '2026-11-01T02:00:00Z',
      },
    ],
    lessonProgress: [
      ...progress('u-an', 'c-cx-101', 100, '2026-11-12T08:00:00Z'),
      ...progress('u-an', 'c-cx-complaints', 50, '2026-11-24T02:30:00Z'),
      ...progress('u-binh', 'c-cx-101', 100, '2026-11-10T07:15:00Z'),
      ...progress('u-binh', 'c-cx-complaints', 100, '2026-11-18T09:30:00Z'),
      ...progress('u-binh', 'c-cx-standards', 50, '2026-11-21T03:00:00Z'),
      ...progress('u-binh', 'c-cx-journey', 25, '2026-11-23T08:20:00Z'),
      ...progress('u-groupadmin', 'c-cx-101', 33, '2026-11-25T01:10:00Z'),
      ...generated.progress,
    ],
    scormAttempts: [],
    // binh.tran finished "Xử lý phàn nàn" (survey included); completed courses have certificates.
    surveyResponses: [
      {
        user_id: 'u-binh',
        lesson_id: 'c-cx-complaints-m2-l2',
        submitted_at: '2026-11-18T09:30:00Z',
        answers: [
          {question_id: 'cpl-rating', text: null, option_ids: ['cpl-rating-1']},
          {question_id: 'cpl-apply', text: null, option_ids: ['cpl-apply-1', 'cpl-apply-2']},
          {
            question_id: 'cpl-story',
            text: 'Khách phàn nàn giao hàng trễ. Lần sau tôi sẽ nghe hết rồi mới giải thích.',
            option_ids: [],
          },
        ],
      },
      ...generated.responses,
    ],
    certificates: [
      {
        id: 'cert-an-101',
        user_id: 'u-an',
        course_id: 'c-cx-101',
        issued_at: '2026-11-12T08:00:00Z',
      },
      {
        id: 'cert-binh-101',
        user_id: 'u-binh',
        course_id: 'c-cx-101',
        issued_at: '2026-11-10T07:15:00Z',
      },
      {
        id: 'cert-binh-complaints',
        user_id: 'u-binh',
        course_id: 'c-cx-complaints',
        issued_at: '2026-11-18T09:30:00Z',
      },
      ...generated.certificates,
    ],
    certificateTemplates: [],
    library: [
      file(
        'f-1',
        'g-lop-a',
        'Sổ tay chăm sóc khách hàng.pdf',
        'application/pdf',
        2_097_152,
        'u-groupadmin',
        '2026-11-20T03:00:00Z',
      ),
      file(
        'f-2',
        'g-lop-a',
        'Kịch bản xử lý phàn nàn.docx',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        65_536,
        'u-groupadmin',
        '2026-11-21T03:00:00Z',
      ),
      file(
        'f-3',
        'g-lop-a',
        'Slide buổi 1 - Trải nghiệm khách hàng.pptx',
        'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        5_242_880,
        'u-an',
        '2026-11-22T03:00:00Z',
      ),
      file(
        'f-4',
        'g-lop-a',
        'Mẫu bản đồ hành trình.png',
        'image/png',
        512_000,
        'u-binh',
        '2026-11-23T03:00:00Z',
      ),
      file(
        'f-5',
        'g-lop-b',
        'Báo cáo NPS quý 3.xlsx',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        18_432,
        'u-groupadmin',
        '2026-11-24T03:00:00Z',
      ),
    ],
    staff: [
      {user_id: 'u-groupadmin', created_at: '2026-10-01T02:00:00Z'},
      {user_id: 'u-trang', created_at: '2026-10-02T02:00:00Z'},
      {user_id: 'u-huy', created_at: '2026-10-10T02:00:00Z'},
      {user_id: 'u-ha', created_at: '2026-11-26T03:00:00Z'},
    ],
    courseAdmins: [
      {user_id: 'u-trang', course_id: 'c-cx-101'},
      {user_id: 'u-trang', course_id: 'c-cx-complaints'},
      {user_id: 'u-trang', course_id: 'c-cx-welcome'},
      {user_id: 'u-huy', course_id: 'c-cx-journey'},
      {user_id: 'u-ha', course_id: 'c-cx-standards'},
    ],
    emailLinks: [],
  };
}
