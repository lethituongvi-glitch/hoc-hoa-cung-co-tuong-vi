import { useMemo, useState } from 'react';
import { QuestionCard } from '../../components/exam/QuestionCard';
import { SectionScoreCards } from '../../components/exam/SectionScoreCards';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Icon } from '../../components/ui/Icon';
import { saveEssayScores } from '../../features/backend/api';
import { evaluateSubmission, submissionQuestions } from '../../features/backend/evaluate';
import type { StoredSubmission } from '../../features/backend/mapping';
import { parseDecimal } from '../../lib/answers';
import { formatNumber } from '../../lib/format';
import {
  ESSAY_MAX_PER_QUESTION,
  clampEssayScore,
  roundScore,
  type EssayScoreMap,
} from '../../lib/scoring';

interface SubmissionDetailProps {
  submission: StoredSubmission;
  onBack: () => void;
  onSaved: (updated: StoredSubmission) => void;
}

export function SubmissionDetail({ submission, onBack, onSaved }: SubmissionDetailProps) {
  const questions = useMemo(() => submissionQuestions(submission), [submission]);
  const essays = questions.filter((q) => q.type === 'essay');
  const [inputs, setInputs] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      essays.map((q) => {
        const v = submission.essayScores[q.id];
        return [q.id, v === undefined ? '' : String(v).replace('.', ',')];
      }),
    ),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const parsed = useMemo(() => {
    const scores: EssayScoreMap = {};
    const errs: Record<string, string> = {};
    for (const q of essays) {
      const raw = inputs[q.id] ?? '';
      if (raw.trim() === '') continue;
      const n = parseDecimal(raw);
      const ok = n === null ? null : clampEssayScore(n);
      if (ok === null) errs[q.id] = `Nhập số từ 0 đến ${formatNumber(ESSAY_MAX_PER_QUESTION)}.`;
      else scores[q.id] = ok;
    }
    return { scores, errs };
  }, [inputs, essays]);

  const preview = useMemo(
    () => evaluateSubmission({ ...submission, essayScores: parsed.scores }),
    [submission, parsed.scores],
  );

  const save = async () => {
    setErrors(parsed.errs);
    if (Object.keys(parsed.errs).length > 0) {
      setStatus({ kind: 'error', text: 'Còn ô điểm chưa hợp lệ.' });
      return;
    }
    setBusy(true);
    setStatus(null);
    try {
      const total = roundScore(Object.values(parsed.scores).reduce((a, b) => a + b, 0));
      await saveEssayScores(submission.id, parsed.scores, total);
      onSaved({ ...submission, essayScores: parsed.scores, gradedAt: new Date().toISOString() });
      setStatus({ kind: 'ok', text: 'Đã lưu điểm tự luận.' });
    } catch (err) {
      setStatus({ kind: 'error', text: err instanceof Error ? err.message : 'Không lưu được.' });
    } finally {
      setBusy(false);
    }
  };

  const { totals } = preview;
  const others = questions.filter((q) => q.type !== 'essay');

  return (
    <div className="stack">
      <div className="row">
        <Button onClick={onBack}>
          <Icon name="arrow-left" /> Danh sách bài nộp
        </Button>
      </div>
      <div className="page__lead">
        <h1>{submission.studentName}</h1>
        <p>
          Lớp {submission.className} ·{' '}
          {submission.submittedAt ? `Nộp lúc ${new Date(submission.submittedAt).toLocaleString('vi-VN')}` : ''}
        </p>
      </div>

      <Card className="stack">
        <h2>
          Tổng điểm: {formatNumber(totals.total)}/{formatNumber(totals.max)}
        </h2>
        <p>
          Trắc nghiệm {formatNumber(totals.autoEarned)}/{formatNumber(totals.autoMax)} · Tự luận{' '}
          {formatNumber(totals.essayEarned)}/{formatNumber(totals.essayMax)}
          {totals.essayPending > 0 ? ` (còn ${totals.essayPending} câu chưa chấm)` : ''}
        </p>
        <SectionScoreCards sections={preview.sections} />
      </Card>

      <h2>Chấm Phần IV – Tự luận</h2>
      {essays.length === 0 && <p>Bài này không có câu tự luận.</p>}
      {essays.map((q) => {
        const err = errors[q.id] ?? parsed.errs[q.id];
        const scoreId = `score-${q.id}`;
        return (
          <Card key={q.id} className="stack">
            <QuestionCard
              question={q}
              answer={submission.answers[q.id]}
              onAnswer={() => undefined}
              review
              essayScore={parsed.scores[q.id]}
            />
            <div className="essay-grade__score">
              <label htmlFor={scoreId} className="field-label">
                Điểm câu {q.number} (tối đa {formatNumber(ESSAY_MAX_PER_QUESTION)})
              </label>
              <input
                id={scoreId}
                className={`input${err ? ' input--invalid' : ''}`}
                type="text"
                inputMode="decimal"
                autoComplete="off"
                value={inputs[q.id] ?? ''}
                aria-invalid={err !== undefined}
                onChange={(e) => setInputs((s) => ({ ...s, [q.id]: e.target.value }))}
              />
              {err && (
                <span className="hint hint--error" role="alert">
                  <Icon name="alert" size={16} /> {err}
                </span>
              )}
            </div>
          </Card>
        );
      })}

      <div className="row">
        <Button variant="primary" onClick={save} disabled={busy || essays.length === 0}>
          {busy ? 'Đang lưu…' : 'Lưu điểm tự luận'}
        </Button>
        {status && (
          <span
            role="status"
            className={status.kind === 'ok' ? 'tag tag--success' : 'hint hint--error'}
          >
            {status.text}
          </span>
        )}
      </div>

      <details className="stack">
        <summary className="field-label">Xem bài làm Phần I–III ({others.length} câu)</summary>
        <div className="review-list">
          {others.map((q) => (
            <Card key={q.id}>
              <QuestionCard
                question={q}
                answer={submission.answers[q.id]}
                onAnswer={() => undefined}
                review
              />
            </Card>
          ))}
        </div>
      </details>
    </div>
  );
}
