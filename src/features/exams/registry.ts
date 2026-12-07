import { BUILTIN_EXAM } from './builtin';
import { sanitizeExam } from './sanitize';
import { BUILTIN_EXAM_ID, type ExamIndex, type ExamSet } from './types';

const indexes = new WeakMap<ExamSet, ExamIndex>();

/** Bảng tra câu theo mã của một bộ đề (nhớ lại kết quả để khỏi dựng lại). */
export function indexExam(exam: ExamSet): ExamIndex {
  let index = indexes.get(exam);
  if (!index) {
    index = { exam, byId: new Map(exam.questions.map((q) => [q.id, q])) };
    indexes.set(exam, index);
  }
  return index;
}

export const BUILTIN_INDEX = indexExam(BUILTIN_EXAM);

/** Bản trong bộ nhớ của trang: dùng được cả khi trình duyệt chặn localStorage. */
const memory = new Map<string, ExamSet>();

const CACHE_PREFIX = 'hoa12-hk1-practice:exam:v1:';

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** Lưu bộ đề trên máy học sinh để bài đang làm dở vẫn mở lại được dù giáo viên đã đổi đề. */
export function cacheExam(exam: ExamSet): void {
  if (exam.id === BUILTIN_EXAM_ID) return;
  memory.set(exam.id, exam);
  try {
    storage()?.setItem(CACHE_PREFIX + exam.id, JSON.stringify(exam));
  } catch {
    /* hết dung lượng: bỏ qua, bài làm vẫn chạy trong bộ nhớ */
  }
}

export function loadCachedExam(id: string): ExamSet | null {
  const inMemory = memory.get(id);
  if (inMemory) return inMemory;
  try {
    const raw = storage()?.getItem(CACHE_PREFIX + id);
    if (!raw) return null;
    const exam = sanitizeExam(JSON.parse(raw));
    return exam && exam.id === id ? exam : null;
  } catch {
    return null;
  }
}

/** Tìm bộ đề theo mã: đề có sẵn hoặc đề đã lưu trên máy. */
export function resolveExamIndex(id: string): ExamIndex | undefined {
  if (id === BUILTIN_EXAM_ID) return BUILTIN_INDEX;
  const exam = loadCachedExam(id);
  return exam ? indexExam(exam) : undefined;
}

const ACTIVE_KEY = 'hoa12-hk1-practice:active-exam:v1';

/** Nhớ mã đề đang mở lần gần nhất, để dùng khi mất mạng lúc tải đề. */
export function rememberActiveExam(id: string): void {
  try {
    storage()?.setItem(ACTIVE_KEY, id);
  } catch {
    /* bỏ qua */
  }
}

export function lastActiveExam(): ExamSet | null {
  try {
    const id = storage()?.getItem(ACTIVE_KEY);
    if (!id) return null;
    return id === BUILTIN_EXAM_ID ? BUILTIN_EXAM : loadCachedExam(id);
  } catch {
    return null;
  }
}
