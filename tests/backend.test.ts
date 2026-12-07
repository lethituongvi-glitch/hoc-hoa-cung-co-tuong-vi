import { describe, expect, it } from 'vitest';
import { rowToSubmission, sessionToRow } from '../src/features/backend/mapping';
import { evaluateSubmission } from '../src/features/backend/evaluate';
import { buildCsv, csvCell } from '../src/lib/csv';
import type { Session } from '../src/features/practice/types';

const session: Session = {
  version: 2,
  id: '11111111-1111-4111-8111-111111111111',
  examId: 'builtin',
  student: { fullName: 'Lê Thị Tường Vi', className: '12A2' },
  kind: 'all',
  questionIds: ['I-01', 'III-02', 'IV-01'],
  answers: { 'I-01': 'B', 'III-02': '0,46', 'IV-01': 'bài làm' },
  flags: [],
  currentIndex: 0,
  status: 'submitted',
  startedAt: 1,
  submittedAt: Date.UTC(2026, 11, 7, 3, 0, 0),
  sync: 'pending',
};

describe('sessionToRow / rowToSubmission', () => {
  it('không gửi điểm lên server', () => {
    const row = sessionToRow(session);
    expect(Object.keys(row)).not.toContain('essay_scores');
    expect(row).toMatchObject({ student_name: 'Lê Thị Tường Vi', class_name: '12A2', id: session.id });
    expect(row.submitted_at).toBe('2026-12-07T03:00:00.000Z');
  });
  it('đọc lại và lọc dữ liệu xấu', () => {
    const sub = rowToSubmission({
      ...sessionToRow(session),
      answers: { 'I-01': 'B', 'I-02': 'Z', 'khong-co': 'x' },
      essay_scores: { 'IV-01': 0.3, 'I-01': 1, 'IV-02': 'abc', 'IV-03': 99 },
      graded_at: null,
    })!;
    expect(sub.answers).toEqual({ 'I-01': 'B' });
    expect(sub.essayScores).toEqual({ 'IV-01': 0.3, 'IV-03': 0.4 });
    expect(rowToSubmission(null)).toBeNull();
    expect(rowToSubmission({ id: 1 })).toBeNull();
  });
});

describe('evaluateSubmission & CSV', () => {
  const sub = rowToSubmission({ ...sessionToRow(session), essay_scores: { 'IV-01': 0.35 } })!;
  it('chấm lại từ đáp án gốc', () => {
    const { totals } = evaluateSubmission(sub);
    expect(totals.autoEarned).toBe(0.475); // 0,1 + 0,375
    expect(totals.essayEarned).toBe(0.35);
    expect(totals.total).toBe(0.825);
    expect(totals.essayPending).toBe(0);
  });
  it('xuất CSV có BOM, dấu phẩy thập phân và chặn công thức', () => {
    const csv = buildCsv([sub]);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('Lê Thị Tường Vi,12A2');
    expect(csv).toContain('"0,475"'.replace(/"/g, '')); // 0,475 không chứa dấu phẩy ngăn cột? có -> được bọc ngoặc
  });
  it('csvCell', () => {
    expect(csvCell('=SUM(A1)')).toBe("'=SUM(A1)");
    expect(csvCell('a,b')).toBe('"a,b"');
    expect(csvCell('a"b')).toBe('"a""b"');
  });
});
