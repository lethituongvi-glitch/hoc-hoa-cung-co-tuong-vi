/**
 * Chấp nhận cả Project URL gốc lẫn địa chỉ API dán nhầm (…/rest/v1/, …/auth/v1/),
 * vì mã nguồn tự nối đường dẫn /rest/v1 và /auth/v1.
 */
export function normalizeSupabaseUrl(raw: string | undefined): string {
  const trimmed = (raw ?? '').trim().replace(/^["']|["']$/g, '');
  return trimmed.replace(/\/+$/, '').replace(/\/(rest|auth)\/v1$/, '').replace(/\/+$/, '');
}

export function normalizeKey(raw: string | undefined): string {
  return (raw ?? '').trim().replace(/^["']|["']$/g, '');
}

/** Khóa kiểu cũ (anon) là JWT; khóa mới (sb_publishable_…) thì không. */
export function isJwtKey(key: string): boolean {
  return key.startsWith('eyJ');
}

const url = normalizeSupabaseUrl(import.meta.env.VITE_SUPABASE_URL as string | undefined);
const anonKey = normalizeKey(import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined);

export const backendConfig = { url, anonKey };
export const isBackendConfigured = url !== '' && anonKey !== '';
