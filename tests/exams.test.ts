import { describe, expect, it } from 'vitest';
import readExcelFile from 'read-excel-file/node';
import { BUILTIN_EXAM } from '../src/features/exams/builtin';
import { buildExamFromSheets, norm, type SheetData } from '../src/features/exams/excel';
import { sanitizeExam, sanitizeQuestion } from '../src/features/exams/sanitize';
import { sanitizeSession } from '../src/features/practice/storage';
import { indexExam } from '../src/features/exams/registry';
import { rowToSubmission, sessionToRow } from '../src/features/backend/mapping';

const info: SheetData = { sheet: 'Thông tin', data: [['Tên đề', 'Đề thử'], ['Năm học', '2026']] };
const p1Header = ['Số câu', 'Chủ đề', 'Đề bài', 'A', 'B', 'C', 'D', 'Đáp án'];

describe('sanitizeExam', () => {
  it('đề có sẵn (47 câu) hợp lệ và giữ nguyên số câu', () => {
    const exam = sanitizeExam(JSON.parse(JSON.stringify(BUILTIN_EXAM)));
    expect(exam).not.toBeNull();
    expect(exam!.questions).toHaveLength(47);
  });
  it('từ chối câu sai cấu trúc và mã câu trùng', () => {
    const q = BUILTIN_EXAM.questions[0]!;
    expect(sanitizeQuestion({ ...q, correct: 'Z' })).toBeNull();
    expect(sanitizeQuestion({ ...q, options: q.type === 'mcq_single' ? q.options.slice(0, 3) : [] })).toBeNull();
    expect(sanitizeQuestion({ ...q, stem: '  ' })).toBeNull();
    expect(sanitizeExam({ id: 'x', title: 't', year: '', questions: [q, q] })).toBeNull();
    expect(sanitizeExam({ id: 'x', title: 't', year: '', questions: [] })).toBeNull();
    expect(sanitizeExam(null)).toBeNull();
  });
  it('bỏ các trường lạ', () => {
    const q = BUILTIN_EXAM.questions[0]!;
    const clean = sanitizeQuestion({ ...q, hack: '<script>' }) as unknown as Record<string, unknown>;
    expect(clean).not.toHaveProperty('hack');
  });
});

describe('norm', () => {
  it('bỏ dấu và ký tự thừa', () => {
    expect(norm('Đề bài')).toBe('debai');
    expect(norm(' Phần  II ')).toBe('phanii');
    expect(norm('Ý a')).toBe('ya');
  });
});

describe('buildExamFromSheets', () => {
  const ok = (rows: unknown[][], header = p1Header) =>
    buildExamFromSheets([info, { sheet: 'Phần I', data: [header, ...rows] as SheetData['data'] }], () => 'id-1');

  it('đọc câu trắc nghiệm, tự đánh số và dựng mã câu', () => {
    const r = ok([[null, 'Ester', 'Câu 1?', 'a1', 'b1', 'c1', 'd1', 'b'], [5, 'Ester', 'Câu 2?', 'a', 'b', 'c', 'd', 'D.']]);
    expect(r.errors).toEqual([]);
    expect(r.exam!.title).toBe('Đề thử');
    expect(r.exam!.questions.map((q) => q.id)).toEqual(['I-01', 'I-05']);
    expect(r.exam!.questions[0]).toMatchObject({ type: 'mcq_single', correct: 'B', topic: 'Ester' });
    expect(r.exam!.questions[1]).toMatchObject({ correct: 'D' });
  });
  it('báo lỗi kèm sheet và dòng, không cho lưu', () => {
    const r = ok([
      [1, 'T', 'Câu 1?', 'a', 'b', 'c', 'd', 'E'],
      [2, 'T', 'Câu 2?', 'a', '', 'c', 'd', 'A'],
      [2, 'T', 'Câu 3?', 'a', 'b', 'c', 'd', 'A'],
      [3, 'T', '', 'a', 'b', 'c', 'd', 'A'],
    ]);
    expect(r.exam).toBeNull();
    expect(r.errors).toEqual(
      expect.arrayContaining([
        expect.stringContaining('Phần I, dòng 2: thiếu hoặc sai Đáp án'),
        expect.stringContaining('Phần I, dòng 3: thiếu phương án B'),
        expect.stringContaining('Phần I, dòng 4: Số câu 2 bị trùng'),
        expect.stringContaining('Phần I, dòng 5: thiếu Đề bài'),
      ]),
    );
  });
  it('báo thiếu cột, thiếu sheet Thông tin, file rỗng', () => {
    expect(ok([[1, 'T', 'x', 'a', 'b', 'c', 'd', 'A']], ['Số câu', 'Đề bài']).errors[0]).toContain('thiếu cột');
    expect(buildExamFromSheets([{ sheet: 'Phần I', data: [p1Header] }]).errors).toEqual(
      expect.arrayContaining([expect.stringContaining('Thiếu sheet "Thông tin"')]),
    );
    expect(ok([]).errors).toContain('Không có câu hỏi nào trong file.');
  });
  it('Phần II: đọc Đ/S, kiểm tra đủ số ý', () => {
    const header = ['Số câu', 'Chủ đề', 'Đề bài', 'Ý a', 'Ý b', 'Ý c', 'Ý d', 'Đáp án'];
    const build = (answer: string, c = 'ý c', d = 'ý d') =>
      buildExamFromSheets([info, { sheet: 'Phần II', data: [header, [1, 'T', 'Đề', 'ý a', 'ý b', c, d, answer]] }]);
    const good = build('Đ S Đúng, sai');
    expect(good.errors).toEqual([]);
    const q = good.exam!.questions[0]!;
    expect(q.type === 'true_false_group' && q.statements.map((s) => s.correct)).toEqual([true, false, true, false]);
    expect(build('Đ S Đ').errors[0]).toContain('cần 4 giá trị');
    expect(build('Đ S X Đ').errors[0]).toContain('cần 4 giá trị');
    expect(build('Đ S', '', '').errors).toEqual([]);
    expect(build('Đ S', '', 'ý d').errors[0]).toContain('liền nhau');
  });
  it('Phần III: đáp án số, sai số mặc định theo chữ số thập phân', () => {
    const header = ['Số câu', 'Chủ đề', 'Đề bài', 'Đáp án', 'Đơn vị', 'Sai số'];
    const r = buildExamFromSheets([
      info,
      { sheet: 'Phần III', data: [header, [1, 'T', 'a', '0,46', 'V', null], [2, 'T', 'b', 2000, 'g', null], [3, 'T', 'c', 7.1, '', 0.1], [4, 'T', 'd', 'abc', '', null]] },
    ]);
    expect(r.errors).toEqual([expect.stringContaining('Phần III, dòng 5')]);
    const ok3 = buildExamFromSheets([
      info,
      { sheet: 'Phần III', data: [header, [1, 'T', 'a', '0,46', 'V', null], [2, 'T', 'b', 2000, 'g', null], [3, 'T', 'c', 7.1, '', 0.1]] },
    ]);
    const qs = ok3.exam!.questions;
    expect(qs[0]).toMatchObject({ correct: 0.46, correctDisplay: '0,46', tolerance: 0.005, unit: 'V' });
    expect(qs[1]).toMatchObject({ correct: 2000, tolerance: 0.5 });
    expect(qs[2]).toMatchObject({ correct: 7.1, correctDisplay: '7,1', tolerance: 0.1 });
  });
  it('bảng: đọc được và báo lỗi khi lệch cột', () => {
    const r = ok([[1, 'T', 'Câu?', 'a', 'b', 'c', 'd', 'A', 'x']], [...p1Header, 'Bảng']);
    expect(r.errors).toEqual([expect.stringContaining('Bảng')]);
    const good = ok([[1, 'T', 'Câu?', 'a', 'b', 'c', 'd', 'A', 'Chất | Nhiệt độ\nX | 10\nY | 20']], [...p1Header, 'Bảng']);
    expect(good.exam!.questions[0]!.table).toEqual({ headers: ['Chất', 'Nhiệt độ'], rows: [['X', '10'], ['Y', '20']] });
  });
});

describe('file Excel mẫu', () => {
  it('hợp lệ, đủ 4 phần, bảng đọc đúng', async () => {
    const sheets = (await readExcelFile('public/mau-de-cuong.xlsx')) as SheetData[];
    const r = buildExamFromSheets(sheets, () => 'tpl');
    expect(r.errors).toEqual([]);
    expect(r.exam!.questions.map((q) => q.id)).toEqual(['I-01', 'I-02', 'II-01', 'III-01', 'IV-01']);
    expect(r.exam!.questions[1]!.table?.rows).toHaveLength(3);
    // đi qua JSON (lưu/đọc server) vẫn hợp lệ và giống nhau
    expect(sanitizeExam(JSON.parse(JSON.stringify(r.exam)))).toEqual(r.exam);
  });
});

describe('bài nộp theo bộ đề', () => {
  const exam = buildExamFromSheets(
    [info, { sheet: 'Phần I', data: [p1Header, [1, 'T', 'Đề?', 'a', 'b', 'c', 'd', 'C']] }],
    () => 'exam-xyz',
  ).exam!;
  const resolve = (id: string) => (id === 'exam-xyz' ? indexExam(exam) : undefined);

  it('gửi exam_id cho đề thêm, không gửi cho đề có sẵn', () => {
    const base = { version: 2 as const, id: 's1', student: { fullName: 'Lê Thị Tường Vi', className: '12A2' }, kind: 'all' as const, questionIds: ['I-01'], answers: { 'I-01': 'C' }, flags: [], currentIndex: 0, status: 'submitted' as const, startedAt: 1, sync: 'pending' as const };
    expect(sessionToRow({ ...base, examId: 'builtin' })).not.toHaveProperty('exam_id');
    expect(sessionToRow({ ...base, examId: 'exam-xyz' })).toMatchObject({ exam_id: 'exam-xyz' });
  });
  it('giáo viên tra câu theo bộ đề của bài nộp', () => {
    const sub = rowToSubmission(
      { id: 's1', student_name: 'Lê Thị Tường Vi', class_name: '12A2', exam_id: 'exam-xyz', question_ids: ['I-01', 'I-02'], answers: { 'I-01': 'C' } },
      resolve,
    )!;
    expect(sub.examId).toBe('exam-xyz');
    expect(sub.questionIds).toEqual(['I-01']);
    expect(sub.questions[0]!.stem).toBe('Đề?');
    // bộ đề không tìm thấy: vẫn hiện bài nộp nhưng không có câu nào
    const orphan = rowToSubmission({ id: 's2', student_name: 'Nguyễn Văn An', class_name: '12A3', exam_id: 'khong-co', question_ids: ['I-01'], answers: {} }, resolve)!;
    expect(orphan.questions).toEqual([]);
  });
  it('phiên làm bài cũ (chưa có examId) vẫn mở được với đề có sẵn; đề lạ thì bỏ', () => {
    const raw = { version: 2, id: 's', student: { fullName: 'Lê Thị Tường Vi', className: '12A2' }, kind: 'all', questionIds: ['I-01'], answers: {}, flags: [], currentIndex: 0, status: 'in_progress', startedAt: 1, sync: 'none' };
    expect(sanitizeSession(raw)?.examId).toBe('builtin');
    expect(sanitizeSession({ ...raw, examId: 'exam-xyz' }, resolve)?.questionIds).toEqual(['I-01']);
    expect(sanitizeSession({ ...raw, examId: 'khong-co' }, resolve)).toBeNull();
  });
});
