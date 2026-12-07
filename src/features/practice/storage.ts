import { BUILTIN_EXAM_ID, type ExamIndex } from '../exams/types';
import { resolveExamIndex } from '../exams/registry';
import { isValidAnswerShape, type AnswerMap } from '../../lib/answers';
import { hasErrors, validateStudent, type Student } from '../../lib/student';
import type { Session, SessionKind, SyncStatus } from './types';

export const STORAGE_KEY = 'hoa12-hk1-practice:session:v2';
const STUDENT_KEY = 'hoa12-hk1-practice:last-student:v1';

export interface LoadResult {
  session: Session | null;
  /** Thông báo nhẹ nhàng khi dữ liệu cũ bị bỏ qua. */
  notice: string | null;
}

const KINDS: SessionKind[] = ['all', 'custom', 'retry'];
const SYNCS: SyncStatus[] = ['none', 'pending', 'synced', 'failed'];

function getStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function isStorageAvailable(): boolean {
  const storage = getStorage();
  if (!storage) return false;
  try {
    const probe = `${STORAGE_KEY}:probe`;
    storage.setItem(probe, '1');
    storage.removeItem(probe);
    return true;
  } catch {
    return false;
  }
}

/** Kiểm tra và làm sạch dữ liệu thô; trả về null nếu không dùng được. */
export function sanitizeSession(
  raw: unknown,
  resolve: (examId: string) => ExamIndex | undefined = resolveExamIndex,
): Session | null {
  if (raw === null || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (r.version !== 2) return null;
  if (typeof r.id !== 'string' || r.id === '') return null;
  if (!KINDS.includes(r.kind as SessionKind)) return null;
  if (r.status !== 'in_progress' && r.status !== 'submitted') return null;
  if (!Array.isArray(r.questionIds)) return null;

  const examId = typeof r.examId === 'string' && r.examId !== '' ? r.examId : BUILTIN_EXAM_ID;
  const questionById = resolve(examId)?.byId;
  if (!questionById) return null;

  const stu = r.student as Partial<Student> | null;
  if (!stu || typeof stu.fullName !== 'string' || typeof stu.className !== 'string') return null;
  if (hasErrors(validateStudent(stu.fullName, stu.className))) return null;

  const questionIds = r.questionIds.filter(
    (id): id is string => typeof id === 'string' && questionById.has(id),
  );
  if (questionIds.length === 0 || questionIds.length !== r.questionIds.length) return null;

  const answers: AnswerMap = {};
  if (r.answers !== null && typeof r.answers === 'object') {
    for (const [id, value] of Object.entries(r.answers as Record<string, unknown>)) {
      const q = questionById.get(id);
      if (q && questionIds.includes(id) && isValidAnswerShape(q, value)) {
        answers[id] = value as AnswerMap[string];
      }
    }
  }

  const flags = Array.isArray(r.flags)
    ? r.flags.filter((id): id is string => typeof id === 'string' && questionIds.includes(id))
    : [];

  const rawIndex = typeof r.currentIndex === 'number' ? Math.trunc(r.currentIndex) : 0;
  const currentIndex = Math.max(0, Math.min(questionIds.length - 1, rawIndex));
  const sync = SYNCS.includes(r.sync as SyncStatus) ? (r.sync as SyncStatus) : 'none';

  return {
    version: 2,
    id: r.id,
    examId,
    student: { fullName: stu.fullName, className: stu.className },
    kind: r.kind as SessionKind,
    questionIds,
    answers,
    flags,
    currentIndex,
    status: r.status,
    startedAt: typeof r.startedAt === 'number' ? r.startedAt : 0,
    submittedAt: typeof r.submittedAt === 'number' ? r.submittedAt : undefined,
    // Bài đã nộp mà đang "pending" sau khi tải lại trang thì coi như cần gửi lại.
    sync: r.status === 'submitted' && sync === 'pending' ? 'failed' : sync,
  };
}

export function loadSession(): LoadResult {
  const storage = getStorage();
  if (!storage) return { session: null, notice: null };
  let text: string | null;
  try {
    text = storage.getItem(STORAGE_KEY);
  } catch {
    return { session: null, notice: null };
  }
  if (text === null) return { session: null, notice: null };

  try {
    const session = sanitizeSession(JSON.parse(text));
    if (session) return { session, notice: null };
  } catch {
    /* rơi xuống phần xử lý dữ liệu hỏng */
  }
  try {
    storage.removeItem(STORAGE_KEY);
  } catch {
    /* bỏ qua */
  }
  return {
    session: null,
    notice: 'Dữ liệu bài làm đã lưu không đọc được nên đã được bỏ qua. Bạn có thể bắt đầu bài mới.',
  };
}

export function saveSession(session: Session | null): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    if (session === null) storage.removeItem(STORAGE_KEY);
    else storage.setItem(STORAGE_KEY, JSON.stringify(session));
  } catch {
    /* hết dung lượng hoặc bị chặn: bỏ qua, bài làm vẫn chạy trong bộ nhớ */
  }
}

/** Họ tên + lớp nhập lần trước, chỉ để điền sẵn vào form (học sinh vẫn phải bấm bắt đầu). */
export function loadLastStudent(): Student | null {
  const storage = getStorage();
  if (!storage) return null;
  try {
    const raw = JSON.parse(storage.getItem(STUDENT_KEY) ?? 'null') as Partial<Student> | null;
    if (raw && typeof raw.fullName === 'string' && typeof raw.className === 'string') {
      return { fullName: raw.fullName, className: raw.className };
    }
  } catch {
    /* bỏ qua */
  }
  return null;
}

export function saveLastStudent(student: Student): void {
  try {
    getStorage()?.setItem(STUDENT_KEY, JSON.stringify(student));
  } catch {
    /* bỏ qua */
  }
}
