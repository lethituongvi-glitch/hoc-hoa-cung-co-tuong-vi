import { useId, useMemo, useState } from 'react';
import { Button } from '../../components/ui/Button';
import { evaluateSubmission } from '../../features/backend/evaluate';
import type { StoredSubmission } from '../../features/backend/mapping';
import { buildCsv } from '../../lib/csv';
import { formatNumber } from '../../lib/format';

interface SubmissionListProps {
  submissions: StoredSubmission[];
  /** Tên bộ đề theo mã, để lọc bài nộp theo bộ đề. */
  examTitles?: Record<string, string>;
  onOpen: (id: string) => void;
}

export function SubmissionList({ submissions, examTitles = {}, onOpen }: SubmissionListProps) {
  const classId = useId();
  const searchId = useId();
  const examFilterId = useId();
  const [examId, setExamId] = useState('');
  const [cls, setCls] = useState('');
  const [search, setSearch] = useState('');
  const [onlyPending, setOnlyPending] = useState(false);

  const rows = useMemo(
    () =>
      submissions.map((sub) => ({ sub, totals: evaluateSubmission(sub).totals })),
    [submissions],
  );
  const classes = useMemo(
    () => [...new Set(submissions.map((s) => s.className))].sort(),
    [submissions],
  );

  const examIds = useMemo(() => [...new Set(submissions.map((s) => s.examId))], [submissions]);

  const visible = rows.filter(({ sub, totals }) => {
    if (examId && sub.examId !== examId) return false;
    if (cls && sub.className !== cls) return false;
    if (onlyPending && totals.essayPending === 0) return false;
    if (search && !sub.studentName.toLowerCase().includes(search.trim().toLowerCase())) return false;
    return true;
  });

  const exportCsv = () => {
    const blob = new Blob([buildCsv(visible.map((r) => r.sub))], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `diem-hoa12-hk1${cls ? `-${cls}` : ''}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="stack">
      <div className="teacher-bar">
        {examIds.length > 1 && (
          <div className="field">
            <label htmlFor={examFilterId} className="field-label">
              Bộ đề
            </label>
            <select id={examFilterId} className="input" value={examId} onChange={(e) => setExamId(e.target.value)}>
              <option value="">Tất cả bộ đề</option>
              {examIds.map((id) => (
                <option key={id} value={id}>
                  {examTitles[id] ?? 'Bộ đề không còn trên máy chủ'}
                </option>
              ))}
            </select>
          </div>
        )}
        <div className="field">
          <label htmlFor={classId} className="field-label">
            Lớp
          </label>
          <select id={classId} className="input" value={cls} onChange={(e) => setCls(e.target.value)}>
            <option value="">Tất cả lớp</option>
            {classes.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor={searchId} className="field-label">
            Tìm theo tên
          </label>
          <input
            id={searchId}
            className="input"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <label className="check">
          <input type="checkbox" checked={onlyPending} onChange={(e) => setOnlyPending(e.target.checked)} />
          <span>Chỉ bài chưa chấm tự luận</span>
        </label>
        <Button onClick={exportCsv} disabled={visible.length === 0}>
          Xuất CSV ({visible.length})
        </Button>
      </div>

      <p role="status">
        Hiển thị {visible.length}/{submissions.length} bài nộp.
      </p>

      {visible.length === 0 ? (
        <p className="empty">Chưa có bài nộp nào khớp bộ lọc.</p>
      ) : (
        <div className="table-scroll">
          <table className="submissions-table">
            <thead>
              <tr>
                <th scope="col">Họ và tên</th>
                <th scope="col">Lớp</th>
                <th scope="col">Nộp lúc</th>
                <th scope="col">Trắc nghiệm</th>
                <th scope="col">Tự luận</th>
                <th scope="col">Tổng</th>
                <th scope="col">
                  <span className="visually-hidden">Thao tác</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {visible.map(({ sub, totals }) => {
                const done = totals.essayPending === 0;
                return (
                  <tr key={sub.id}>
                    <th scope="row">{sub.studentName}</th>
                    <td data-label="Lớp">{sub.className}</td>
                    <td data-label="Nộp lúc">
                      {sub.submittedAt ? new Date(sub.submittedAt).toLocaleString('vi-VN') : ''}
                    </td>
                    <td data-label="Trắc nghiệm">
                      {formatNumber(totals.autoEarned)}/{formatNumber(totals.autoMax)}
                    </td>
                    <td data-label="Tự luận">
                      {done ? `${formatNumber(totals.essayEarned)}/${formatNumber(totals.essayMax)}` : 'Chưa chấm'}
                    </td>
                    <td data-label="Tổng">{done ? `${formatNumber(totals.total)}/${formatNumber(totals.max)}` : '—'}</td>
                    <td className="submissions-table__action">
                      <Button onClick={() => onOpen(sub.id)}>{done ? 'Xem / sửa điểm' : 'Chấm bài'}</Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
