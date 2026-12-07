import type { AnswerMap } from '../../lib/answers';
import type { Student } from '../../lib/student';

export type SessionKind = 'all' | 'custom' | 'retry';
export type SessionStatus = 'in_progress' | 'submitted';
/** none = không gửi lên server · pending = đang/chờ gửi · synced = giáo viên đã nhận · failed = gửi lỗi */
export type SyncStatus = 'none' | 'pending' | 'synced' | 'failed';

export interface Session {
  version: 2;
  /** Bộ đề của bài làm này (đề có sẵn: 'builtin'). Bài cũ không có trường này thì coi là đề có sẵn. */
  examId: string;
  /** Mã bài nộp (UUID), dùng để gửi lên server không bị trùng khi gửi lại. */
  id: string;
  student: Student;
  kind: SessionKind;
  questionIds: string[];
  answers: AnswerMap;
  flags: string[];
  currentIndex: number;
  status: SessionStatus;
  startedAt: number;
  submittedAt?: number;
  sync: SyncStatus;
}
