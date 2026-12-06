import { evaluateSubmission } from '../features/backend/evaluate';
import type { StoredSubmission } from '../features/backend/mapping';

/** Chặn công thức Excel (=, +, -, @) và thoát dấu ngoặc kép / dấu phẩy. */
export function csvCell(value: string | number): string {
  let text = String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

const toVi = (n: number) => String(n).replace('.', ',');

export function buildCsv(submissions: StoredSubmission[]): string {
  const header = [
    'Họ và tên',
    'Lớp',
    'Nộp lúc',
    'Trắc nghiệm (Phần I-III)',
    'Tự luận (Phần IV)',
    'Tổng',
    'Điểm tối đa',
    'Tình trạng chấm tự luận',
  ];
  const lines = [header.map(csvCell).join(',')];
  for (const sub of submissions) {
    const { totals } = evaluateSubmission(sub);
    const graded = totals.essayPending === 0;
    const when = sub.submittedAt ? new Date(sub.submittedAt).toLocaleString('vi-VN') : '';
    lines.push(
      [
        sub.studentName,
        sub.className,
        when,
        toVi(totals.autoEarned),
        graded || totals.essayEarned > 0 ? toVi(totals.essayEarned) : '',
        graded ? toVi(totals.total) : '',
        toVi(totals.max),
        graded ? 'Đã chấm' : 'Chưa chấm xong',
      ]
        .map(csvCell)
        .join(','),
    );
  }
  // BOM để Excel mở đúng tiếng Việt.
  return '\uFEFF' + lines.join('\r\n');
}
