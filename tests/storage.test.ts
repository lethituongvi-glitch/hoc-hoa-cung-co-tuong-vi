import { describe, expect, it } from 'vitest';
import { sanitizeSession } from '../src/features/practice/storage';
import { practiceReducer } from '../src/features/practice/reducer';

const base = {
  version: 2,
  id: 'abc',
  student: { fullName: 'Lê Thị Tường Vi', className: '12A2' },
  sync: 'none',
  kind: 'all',
  questionIds: ['I-01', 'II-01', 'III-02'],
  answers: { 'I-01': 'B', 'II-01': { a: true }, 'III-02': '0,46' },
  flags: ['I-01'],
  currentIndex: 1,
  status: 'in_progress',
  startedAt: 1,
};

describe('sanitizeSession', () => {
  it('giữ nguyên dữ liệu hợp lệ', () => {
    expect(sanitizeSession(base)).toMatchObject({ currentIndex: 1, flags: ['I-01'], answers: base.answers });
  });
  it('bỏ qua dữ liệu hỏng', () => {
    expect(sanitizeSession(null)).toBeNull();
    expect(sanitizeSession({ ...base, version: 3 })).toBeNull();
    expect(sanitizeSession({ ...base, questionIds: ['khong-ton-tai'] })).toBeNull();
    expect(sanitizeSession({ ...base, questionIds: [] })).toBeNull();
    expect(sanitizeSession({ ...base, student: { fullName: 'Vi', className: '12A2' } })).toBeNull();
    expect(sanitizeSession({ ...base, student: undefined })).toBeNull();
  });
  it('loại đáp án sai dạng và kẹp currentIndex', () => {
    const s = sanitizeSession({ ...base, answers: { 'I-01': 'Z', 'III-02': 5 }, currentIndex: 99 })!;
    expect(s.answers).toEqual({});
    expect(s.currentIndex).toBe(2);
  });
});

describe('sanitizeSession – bài đã nộp', () => {
  it('đang pending sau khi tải lại thì chuyển thành failed để gửi lại', () => {
    expect(sanitizeSession({ ...base, status: 'submitted', sync: 'pending' })?.sync).toBe('failed');
    expect(sanitizeSession({ ...base, status: 'submitted', sync: 'synced' })?.sync).toBe('synced');
  });
});

describe('practiceReducer', () => {
  it('trả lời, xoá đáp án rỗng, gắn cờ, chuyển câu, nộp bài', () => {
    let s = practiceReducer(null, { type: 'start', id: 'x', examId: 'builtin', student: { fullName: 'Lê Thị Tường Vi', className: '12A2' }, questionIds: ['I-01', 'I-02'], kind: 'all', now: 1 })!;
    s = practiceReducer(s, { type: 'answer', id: 'I-01', value: 'A' })!;
    expect(s.answers['I-01']).toBe('A');
    s = practiceReducer(s, { type: 'answer', id: 'I-01', value: '' })!;
    expect(s.answers['I-01']).toBeUndefined();
    s = practiceReducer(s, { type: 'toggleFlag', id: 'I-02' })!;
    expect(s.flags).toEqual(['I-02']);
    s = practiceReducer(s, { type: 'toggleFlag', id: 'I-02' })!;
    expect(s.flags).toEqual([]);
    s = practiceReducer(s, { type: 'goTo', index: 10 })!;
    expect(s.currentIndex).toBe(1);
    s = practiceReducer(s, { type: 'submit', now: 5, upload: true })!;
    expect(s.status).toBe('submitted');
    expect(s.sync).toBe('pending');
    expect(practiceReducer(s, { type: 'reset' })).toBeNull();
  });
});
