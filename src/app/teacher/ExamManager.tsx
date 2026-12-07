import { useId, useState, type ChangeEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import {
  AuthError,
  createExamSet,
  deleteExamSet,
  setActiveExam,
} from '../../features/backend/api';
import type { StoredSubmission } from '../../features/backend/mapping';
import { BUILTIN_EXAM } from '../../features/exams/builtin';
import { parseExamFile, type ImportResult } from '../../features/exams/excel';
import { BUILTIN_EXAM_ID, type ExamRecord, type ExamSet } from '../../features/exams/types';
import { SECTION_LABELS, SECTION_ORDER, countBySection } from '../../features/questions';
import { AI_PROMPT } from './aiPrompt';
import { ExamPreview } from './ExamPreview';

interface ExamManagerProps {
  records: ExamRecord[];
  submissions: StoredSubmission[];
  /** Tải lại dữ liệu sau khi thêm, mở hoặc xóa bộ đề. */
  onChanged: () => Promise<void>;
  /** Phiên đăng nhập hết hạn. */
  onAuthExpired: () => void;
}

const TEMPLATE_URL = `${import.meta.env.BASE_URL}mau-de-cuong.xlsx`;

function summarize(exam: ExamSet): string {
  const counts = countBySection(exam.questions);
  return SECTION_ORDER.filter((id) => counts[id] > 0)
    .map((id) => `${SECTION_LABELS[id].split('.')[0]}: ${counts[id]} câu`)
    .join(' · ');
}

export function ExamManager({ records, submissions, onChanged, onAuthExpired }: ExamManagerProps) {
  const fileId = useId();
  const titleId = useId();
  const yearId = useId();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [title, setTitle] = useState('');
  const [year, setYear] = useState('');
  const [activateNow, setActivateNow] = useState(false);
  const [toDelete, setToDelete] = useState<ExamRecord | null>(null);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const activeId = records.find((r) => r.isActive)?.exam.id ?? BUILTIN_EXAM_ID;
  const all: { exam: ExamSet; builtin: boolean }[] = [
    { exam: BUILTIN_EXAM, builtin: true },
    ...records.map((r) => ({ exam: r.exam, builtin: false })),
  ];
  const countFor = (id: string) => submissions.filter((s) => s.examId === id).length;

  /** Chạy một thao tác với máy chủ; lỗi hiển thị tại chỗ, hết phiên đăng nhập thì về trang đăng nhập. */
  const run = async (action: () => Promise<void>, okText: string): Promise<boolean> => {
    setBusy(true);
    setMessage(null);
    try {
      await action();
      await onChanged();
      setMessage({ kind: 'ok', text: okText });
      return true;
    } catch (err) {
      if (err instanceof AuthError) onAuthExpired();
      else setMessage({ kind: 'error', text: err instanceof Error ? err.message : 'Không thực hiện được.' });
      return false;
    } finally {
      setBusy(false);
    }
  };

  const pickFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // cho phép chọn lại đúng file đó sau khi sửa
    if (!file) return;
    setMessage(null);
    setResult(null);
    setBusy(true);
    const parsed = await parseExamFile(file);
    setBusy(false);
    setResult(parsed);
    setTitle(parsed.exam?.title ?? '');
    setYear(parsed.exam?.year ?? '');
    setActivateNow(false);
  };

  const save = async () => {
    if (!result?.exam) return;
    const exam: ExamSet = { ...result.exam, title: title.trim(), year: year.trim() };
    if (exam.title === '') {
      setMessage({ kind: 'error', text: 'Hãy nhập tên đề.' });
      return;
    }
    const ok = await run(async () => {
      await createExamSet(exam);
      if (activateNow) await setActiveExam(exam.id);
    }, activateNow ? 'Đã lưu bộ đề và mở cho học sinh.' : 'Đã lưu bộ đề. Bấm "Mở cho học sinh" khi bạn muốn dùng.');
    if (ok) setResult(null);
  };

  const copyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(AI_PROMPT);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="stack">
      <Card className="stack">
        <h2>Bộ đề</h2>
        <p>
          Học sinh chỉ làm <strong>một bộ đề đang mở</strong>. Bài đã nộp luôn được chấm theo đúng bộ đề học sinh đã
          làm, nên đổi đề không làm sai điểm cũ.
        </p>
        <ul className="exam-list">
          {all.map(({ exam, builtin }) => {
            const active = exam.id === activeId;
            const n = countFor(exam.id);
            const record = records.find((r) => r.exam.id === exam.id);
            return (
              <li key={exam.id} className="exam-item">
                <div className="exam-item__head">
                  <div>
                    <h3>{exam.title}</h3>
                    <p className="exam-item__meta">
                      {exam.year ? `${exam.year} · ` : ''}
                      {exam.questions.length} câu · {summarize(exam)} · {n} bài nộp
                      {builtin ? ' · đề có sẵn' : ''}
                    </p>
                  </div>
                  {active && <span className="badge badge--ok">Đang mở cho học sinh</span>}
                </div>
                <div className="row">
                  {!active && (
                    <Button
                      variant="primary"
                      disabled={busy}
                      onClick={() =>
                        void run(() => setActiveExam(exam.id), `Đã mở "${exam.title}" cho học sinh.`)
                      }
                    >
                      Mở cho học sinh
                    </Button>
                  )}
                  <Button onClick={() => setPreviewId(previewId === exam.id ? null : exam.id)}>
                    {previewId === exam.id ? 'Ẩn câu hỏi' : 'Xem câu hỏi'}
                  </Button>
                  {record && (
                    <Button variant="ghost" disabled={busy || active || n > 0} onClick={() => setToDelete(record)}>
                      Xóa
                    </Button>
                  )}
                </div>
                {record && (active || n > 0) && (
                  <p className="hint">
                    {active
                      ? 'Đang mở cho học sinh nên chưa xóa được. Hãy mở bộ đề khác trước.'
                      : 'Đã có bài nộp nên không xóa được.'}
                  </p>
                )}
                {previewId === exam.id && <ExamPreview questions={exam.questions} />}
              </li>
            );
          })}
        </ul>
      </Card>

      {message && (
        <p role={message.kind === 'error' ? 'alert' : 'status'} className={message.kind === 'error' ? 'hint hint--error' : 'hint'}>
          {message.text}
        </p>
      )}

      <Card className="stack">
        <h2>Thêm bộ đề từ file Excel</h2>
        <ol className="steps">
          <li>
            Tải <a href={TEMPLATE_URL} download>file Excel mẫu</a> (có hướng dẫn trong sheet đầu tiên).
          </li>
          <li>
            Điền đề cương vào file mẫu. Nếu đề đang ở file PDF/Word, bạn có thể nhờ AI chuyển giúp bằng câu lệnh bên
            dưới, <strong>rồi tự đọc lại đáp án</strong>.
          </li>
          <li>Chọn file đã điền, kiểm tra phần xem trước rồi bấm Lưu.</li>
        </ol>

        <details className="ai-prompt">
          <summary>Câu lệnh gửi cho AI để chuyển PDF/Word sang Excel mẫu</summary>
          <textarea className="input input--area" readOnly rows={12} value={AI_PROMPT} aria-label="Câu lệnh gửi cho AI" />
          <div>
            <Button onClick={() => void copyPrompt()}>Sao chép câu lệnh</Button>
            {copied && <span role="status"> Đã sao chép.</span>}
          </div>
        </details>

        <div className="field">
          <label htmlFor={fileId} className="field-label">
            Chọn file Excel (.xlsx)
          </label>
          <input
            id={fileId}
            className="input"
            type="file"
            accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            disabled={busy}
            onChange={(e) => void pickFile(e)}
          />
        </div>

        {result && result.errors.length > 0 && (
          <div role="alert" className="import-errors">
            <p>
              <strong>File chưa dùng được. Hãy sửa {result.errors.length} lỗi sau trong Excel rồi chọn lại file:</strong>
            </p>
            <ul>
              {result.errors.slice(0, 50).map((err, i) => (
                <li key={i}>{err}</li>
              ))}
            </ul>
            {result.errors.length > 50 && <p>… và {result.errors.length - 50} lỗi khác.</p>}
          </div>
        )}

        {result?.exam && (
          <div className="stack">
            <p role="status">
              <strong>Đọc được {result.exam.questions.length} câu</strong> ({summarize(result.exam)}). Hãy xem trước
              và kiểm tra đáp án trước khi lưu.
            </p>
            {result.warnings.length > 0 && (
              <div className="import-warnings">
                <p>
                  <strong>Lưu ý ({result.warnings.length}):</strong>
                </p>
                <ul>
                  {result.warnings.slice(0, 30).map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              </div>
            )}
            <div className="field">
              <label htmlFor={titleId} className="field-label">
                Tên đề
              </label>
              <input id={titleId} className="input" value={title} maxLength={200} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor={yearId} className="field-label">
                Năm học
              </label>
              <input id={yearId} className="input input--short" value={year} maxLength={50} onChange={(e) => setYear(e.target.value)} />
            </div>
            <details open>
              <summary>Xem trước {result.exam.questions.length} câu hỏi</summary>
              <ExamPreview questions={result.exam.questions} />
            </details>
            <label className="check">
              <input type="checkbox" checked={activateNow} onChange={(e) => setActivateNow(e.target.checked)} />
              <span>Mở cho học sinh ngay sau khi lưu</span>
            </label>
            <div className="row">
              <Button variant="primary" disabled={busy} onClick={() => void save()}>
                Lưu bộ đề
              </Button>
              <Button variant="ghost" disabled={busy} onClick={() => setResult(null)}>
                Bỏ file này
              </Button>
            </div>
          </div>
        )}
      </Card>

      <ConfirmDialog
        open={toDelete !== null}
        title="Xóa bộ đề?"
        confirmLabel="Xóa bộ đề"
        danger
        onConfirm={() => {
          const target = toDelete;
          setToDelete(null);
          if (target) void run(() => deleteExamSet(target.exam.id), `Đã xóa "${target.exam.title}".`);
        }}
        onCancel={() => setToDelete(null)}
      >
        Bộ đề &quot;{toDelete?.exam.title}&quot; sẽ bị xóa vĩnh viễn. Thao tác này không thể hoàn tác.
      </ConfirmDialog>
    </div>
  );
}
