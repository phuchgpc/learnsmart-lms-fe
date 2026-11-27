/** In-memory records of the mock backend (server-side shapes, not API responses). */
import type {LessonKind} from '@/features/learner/model/types';
import type {LearningStatus} from '@/shared/model/learningStatus';

export interface UserRecord {
  id: string;
  email: string;
  full_name: string;
  /** null = invited, no password yet (status `pending`). */
  password: string | null;
  is_active: boolean;
  is_staff: boolean;
  avatar_url: string | null;
  created_at: string;
  last_login: string | null;
}

export interface GroupRecord {
  id: string;
  name: string;
  description: string;
  cover_url: string | null;
  seat_limit: number;
  admin_id: string;
  created_at: string;
}

export interface MembershipRecord {
  group_id: string;
  user_id: string;
  blocked: boolean;
  joined_at: string;
}

export interface TopicRecord {
  id: string;
  group_id: string;
  name: string;
}

export interface CourseRecord {
  id: string;
  title: string;
  description: string;
  thumbnail_url: string | null;
  published_at: string;
  modules: {
    id: string;
    title: string;
    order: number;
    lessons: {id: string; title: string; kind: LessonKind; order: number}[];
  }[];
}

export interface AssignmentRecord {
  group_id: string;
  course_id: string;
  assigned_at: string;
  topic_ids: string[];
}

export interface LearningPathRecord {
  id: string;
  title: string;
  description: string;
  cover_url: string | null;
  course_ids: string[];
}

export interface ProgressRecord {
  user_id: string;
  course_id: string;
  status: LearningStatus;
  percent: number;
}

export interface LibraryRecord {
  id: string;
  group_id: string;
  original_name: string;
  content_type: string;
  size_bytes: number;
  uploaded_by: string;
  created_at: string;
  /** pending until the upload is confirmed. */
  state: 'pending' | 'ready';
  /** Object URL of the uploaded bytes (mock only; lost on reload). */
  blob_url?: string;
}

export interface EmailLinkRecord {
  kind: 'reset' | 'invitation';
  user_id: string;
  token: string;
  expires_at: number;
  used: boolean;
}

export interface MockDatabase {
  users: UserRecord[];
  groups: GroupRecord[];
  memberships: MembershipRecord[];
  topics: TopicRecord[];
  courses: CourseRecord[];
  assignments: AssignmentRecord[];
  learningPaths: LearningPathRecord[];
  progress: ProgressRecord[];
  library: LibraryRecord[];
  emailLinks: EmailLinkRecord[];
}
