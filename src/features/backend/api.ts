import { backendConfig, isBackendConfigured, isJwtKey } from './config';
import { rowToSubmission, sessionToRow, type StoredSubmission } from './mapping';
import type { Session } from '../practice/types';
import type { EssayScoreMap } from '../../lib/scoring';

const TOKEN_KEY = 'hoa12-hk1-teacher-token';

export class AuthError extends Error {}

function requireConfig() {
  if (!isBackendConfigured) throw new Error('Chưa cấu hình Supabase (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY).');
  return backendConfig;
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
      apikey: anonKey,
      // Khóa kiểu cũ là JWT nên gửi kèm Bearer; khóa sb_publishable_… chỉ cần header apikey.
      ...(isJwtKey(anonKey) ? { Authorization: `Bearer ${anonKey}` } : {}),
      'Content-Type': 'application/json',
      Prefer: 'return=minimal',
    },
    body: JSON.stringify(sessionToRow(session)),
  });
  if (res.status === 409) return; // đã có bài cùng mã: lần gửi trước thực ra đã thành công
  if (!res.ok) throw new Error(`Gửi bài thất bại (mã ${res.status}).`);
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
  if (!res.ok) throw new Error(`Yêu cầu thất bại (mã ${res.status}).`);
  return res;
}

export async function listSubmissions(): Promise<StoredSubmission[]> {
  const res = await teacherFetch('submissions?select=*&order=submitted_at.desc&limit=1000');
  const rows = (await res.json()) as unknown;
  if (!Array.isArray(rows)) throw new Error('Dữ liệu trả về không hợp lệ.');
  return rows.map(rowToSubmission).filter((s): s is StoredSubmission => s !== null);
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
