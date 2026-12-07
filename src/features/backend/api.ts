import { BUILTIN_EXAM } from '../exams/builtin';
import { indexExam } from '../exams/registry';
import { sanitizeExam } from '../exams/sanitize';
import { BUILTIN_EXAM_ID, type ExamIndex, type ExamRecord, type ExamSet } from '../exams/types';
import type { Session } from '../practice/types';
import type { EssayScoreMap } from '../../lib/scoring';
import { backendConfig, isBackendConfigured, isJwtKey } from './config';
import { rowToSubmission, sessionToRow, type StoredSubmission } from './mapping';

const TOKEN_KEY = 'hoa12-hk1-teacher-token';

export class AuthError extends Error {}

/** Server trả mã lỗi HTTP không mong đợi. */
export class HttpError extends Error {
  readonly status: number;
  constructor(status: number) {
    super(`Yêu cầu thất bại (mã ${status}).`);
    this.status = status;
  }
}

function requireConfig() {
  if (!isBackendConfigured) throw new Error('Chưa cấu hình Supabase (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY).');
  return backendConfig;
}

/** Header cho học sinh (khóa anon). Khóa kiểu cũ là JWT nên gửi kèm Bearer; sb_publishable_… chỉ cần apikey. */
function anonHeaders(anonKey: string): Record<string, string> {
  return { apikey: anonKey, ...(isJwtKey(anonKey) ? { Authorization: `Bearer ${anonKey}` } : {}) };
}

/**
 * Học sinh gửi bài. Không dùng ON CONFLICT (cần quyền SELECT mà học sinh không có).
 * Gửi lại cùng một mã bài sẽ bị server từ chối vì trùng khoá (409), nghĩa là bài đã được lưu từ lần trước.
 */
export async function uploadSubmission(session: Session): Promise<void> {
  const { url, anonKey } = requireConfig();
  const res = await fetch(`${url}/rest/v1/submissions`, {
    method: 'POST',
    headers: {
      ...anonHeaders(anonKey),
      'Content-Type': 'application/json',
      Prefer: 'return=minimal',
    },
    body: JSON.stringify(sessionToRow(session)),
  });
  if (res.status === 409) return; // đã có bài cùng mã: lần gửi trước thực ra đã thành công
  if (!res.ok) throw new Error(`Gửi bài thất bại (mã ${res.status}).`);
}

/**
 * Học sinh lấy bộ đề đang mở. Trả về null khi không có đề nào được mở hoặc server chưa nâng cấp
 * (chưa có bảng exam_sets) — khi đó dùng đề có sẵn. Lỗi mạng hoặc lỗi server thì ném lỗi.
 */
export async function fetchActiveExam(signal?: AbortSignal): Promise<ExamSet | null> {
  const { url, anonKey } = requireConfig();
  const res = await fetch(
    `${url}/rest/v1/exam_sets?select=id,title,year,questions&is_active=eq.true&limit=1`,
    { headers: anonHeaders(anonKey), signal },
  );
  if (res.status === 404 || res.status === 401 || res.status === 403) return null;
  if (!res.ok) throw new HttpError(res.status);
  const rows = (await res.json()) as unknown;
  if (!Array.isArray(rows) || rows.length === 0) return null;
  const exam = sanitizeExam(rows[0]);
  if (!exam) throw new Error('Bộ đề trên máy chủ không đọc được. Hãy báo giáo viên.');
  return exam;
}

export function getTeacherToken(): string | null {
  try {
    return window.sessionStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function teacherSignOut(): void {
  try {
    window.sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    /* bỏ qua */
  }
}

export async function teacherSignIn(email: string, password: string): Promise<void> {
  const { url, anonKey } = requireConfig();
  const res = await fetch(`${url}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: anonKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (res.status === 400 || res.status === 401) throw new AuthError('Email hoặc mật khẩu không đúng.');
  if (!res.ok) throw new Error(`Không đăng nhập được (mã ${res.status}).`);
  const data = (await res.json()) as { access_token?: unknown };
  if (typeof data.access_token !== 'string') throw new Error('Phản hồi đăng nhập không hợp lệ.');
  window.sessionStorage.setItem(TOKEN_KEY, data.access_token);
}

async function teacherFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const { url, anonKey } = requireConfig();
  const token = getTeacherToken();
  if (!token) throw new AuthError('Bạn chưa đăng nhập.');
  const res = await fetch(`${url}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: anonKey,
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...init.headers,
    },
  });
  if (res.status === 401 || res.status === 403) {
    teacherSignOut();
    throw new AuthError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
  }
  if (!res.ok) throw new HttpError(res.status);
  return res;
}

/** Tìm bộ đề theo mã: đề có sẵn cộng các đề giáo viên đã thêm. */
export function makeExamResolver(exams: ExamSet[]): (examId: string) => ExamIndex | undefined {
  const byId = new Map<string, ExamIndex>([[BUILTIN_EXAM_ID, indexExam(BUILTIN_EXAM)]]);
  for (const exam of exams) byId.set(exam.id, indexExam(exam));
  return (id) => byId.get(id);
}

export async function listSubmissions(exams: ExamSet[] = []): Promise<StoredSubmission[]> {
  const res = await teacherFetch('submissions?select=*&order=submitted_at.desc&limit=1000');
  const rows = (await res.json()) as unknown;
  if (!Array.isArray(rows)) throw new Error('Dữ liệu trả về không hợp lệ.');
  const resolve = makeExamResolver(exams);
  return rows.map((r) => rowToSubmission(r, resolve)).filter((s): s is StoredSubmission => s !== null);
}

export async function saveEssayScores(id: string, scores: EssayScoreMap, total: number): Promise<void> {
  await teacherFetch(`submissions?id=eq.${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { Prefer: 'return=minimal' },
    body: JSON.stringify({
      essay_scores: scores,
      essay_total: total,
      graded_at: new Date().toISOString(),
    }),
  });
}

/** Giáo viên: danh sách bộ đề trên server. Chưa nâng cấp bảng (404) thì coi như chưa có đề nào. */
export async function listExamSets(): Promise<ExamRecord[]> {
  let res: Response;
  try {
    res = await teacherFetch('exam_sets?select=id,title,year,questions,is_active,created_at&order=created_at.desc');
  } catch (err) {
    if (err instanceof HttpError && err.status === 404) return [];
    throw err;
  }
  const rows = (await res.json()) as unknown;
  if (!Array.isArray(rows)) throw new Error('Dữ liệu trả về không hợp lệ.');
  const records: ExamRecord[] = [];
  for (const raw of rows as Record<string, unknown>[]) {
    const exam = sanitizeExam(raw);
    if (!exam) continue; // bộ đề hỏng: bỏ qua, không làm hỏng cả trang
    records.push({
      exam,
      isActive: raw.is_active === true,
      createdAt: typeof raw.created_at === 'string' ? raw.created_at : '',
    });
  }
  return records;
}

export class ExamTableMissingError extends Error {}

export async function createExamSet(exam: ExamSet): Promise<void> {
  try {
    await teacherFetch('exam_sets', {
      method: 'POST',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify({
        id: exam.id,
        title: exam.title,
        year: exam.year,
        questions: exam.questions,
        is_active: false,
      }),
    });
  } catch (err) {
    if (err instanceof HttpError && err.status === 404) {
      throw new ExamTableMissingError('Máy chủ chưa có bảng bộ đề. Hãy chạy file supabase/exam_sets.sql (xem hướng dẫn).');
    }
    throw err;
  }
}

/** Mở một bộ đề cho học sinh (id = null: dùng đề có sẵn). Chỉ một bộ được mở tại một thời điểm. */
export async function setActiveExam(id: string | null): Promise<void> {
  const target = id === null || id === BUILTIN_EXAM_ID ? null : id;
  await teacherFetch('exam_sets?is_active=eq.true', {
    method: 'PATCH',
    headers: { Prefer: 'return=minimal' },
    body: JSON.stringify({ is_active: false }),
  });
  if (target !== null) {
    await teacherFetch(`exam_sets?id=eq.${encodeURIComponent(target)}`, {
      method: 'PATCH',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify({ is_active: true }),
    });
  }
}

export async function deleteExamSet(id: string): Promise<void> {
  try {
    await teacherFetch(`exam_sets?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' });
  } catch (err) {
    if (err instanceof HttpError && err.status === 409) {
      throw new Error('Bộ đề này đã có bài nộp nên không xóa được. Bạn có thể ngừng mở nó cho học sinh.', { cause: err });
    }
    throw err;
  }
}
