import { describe, expect, it } from 'vitest';
import { isJwtKey, normalizeKey, normalizeSupabaseUrl } from '../src/features/backend/config';

describe('normalizeSupabaseUrl', () => {
  const base = 'https://abcdefghijklmnopqrst.supabase.co';
  it('giữ nguyên URL gốc', () => {
    expect(normalizeSupabaseUrl(base)).toBe(base);
    expect(normalizeSupabaseUrl(`${base}/`)).toBe(base);
  });
  it('sửa URL dán nhầm dạng API', () => {
    expect(normalizeSupabaseUrl(`${base}/rest/v1/`)).toBe(base);
    expect(normalizeSupabaseUrl(`${base}/rest/v1`)).toBe(base);
    expect(normalizeSupabaseUrl(`${base}/auth/v1/`)).toBe(base);
    expect(normalizeSupabaseUrl(`  "${base}"  `)).toBe(base);
  });
  it('rỗng khi thiếu', () => {
    expect(normalizeSupabaseUrl(undefined)).toBe('');
    expect(normalizeSupabaseUrl('  ')).toBe('');
  });
});

describe('khóa', () => {
  it('chuẩn hóa và nhận dạng JWT', () => {
    expect(normalizeKey(' "sb_publishable_x" ')).toBe('sb_publishable_x');
    expect(isJwtKey('eyJhbGciOi')).toBe(true);
    expect(isJwtKey('sb_publishable_x')).toBe(false);
  });
});
