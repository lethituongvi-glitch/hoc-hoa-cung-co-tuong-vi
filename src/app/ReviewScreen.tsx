import { useMemo, useState } from 'react';
import { QuestionCard } from '../components/exam/QuestionCard';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Icon } from '../components/ui/Icon';
import { usePractice } from '../features/practice/usePractice';
import { scoreSession, type QuestionResult } from '../lib/scoring';
import './app.css';

type Filter = 'all' | 'wrong' | 'flagged';

function StatusTags({ result }: { result: QuestionResult }) {
  if (result.section === 'IV') {
    return (
      <span className="tag tag--neutral">
        <Icon name="minus" size={16} /> {result.answered ? 'Chờ giáo viên chấm' : 'Chưa làm · chờ giáo viên chấm'}
      </span>
    );
  }
  if (!result.answered) {
    return (
      <span className="tag tag--warning">
        <Icon name="alert" size={16} /> Chưa làm
      </span>
    );
  }
  if (result.section === 'II') {
    return (
      <span className={`tag ${result.isWrong ? 'tag--danger' : 'tag--success'}`}>
        <Icon name={result.isWrong ? 'cross' : 'check'} size={16} /> Đúng {result.correctCount}/4 ý
      </span>
    );
  }
  return result.isWrong ? (
    <span className="tag tag--danger">
      <Icon name="cross" size={16} /> Sai
    </span>
  ) : (
    <span className="tag tag--success">
      <Icon name="check" size={16} /> Đúng
    </span>
  );
}

export function ReviewScreen({ onBack }: { onBack: () => void }) {
  const { session, questions } = usePractice();
  const [filter, setFilter] = useState<Filter>('all');

  const results = useMemo(
    () => (session ? scoreSession(questions, session.answers).results : []),
    [session, questions],
  );
  if (!session) return null;

  const wrongCount = results.filter((r) => r.isWrong).length;
  const flaggedCount = session.flags.length;

  const visible = questions.filter((q) => {
    if (filter === 'wrong') return results.find((r) => r.id === q.id)?.isWrong;
    if (filter === 'flagged') return session.flags.includes(q.id);
    return true;
  });

  const options: { id: Filter; label: string }[] = [
    { id: 'all', label: `Tất cả (${questions.length})` },
    { id: 'wrong', label: `Chỉ câu sai (${wrongCount})` },
    { id: 'flagged', label: `Chỉ câu gắn cờ (${flaggedCount})` },
  ];

  return (
    <main id="main" className="page">
      <div className="page__lead">
        <h1>Xem lại bài làm</h1>
        <p>Đối chiếu đáp án của bạn với đáp án đúng và lời giải. Phần tự luận do giáo viên chấm.</p>
      </div>
      <div className="row">
        <Button onClick={onBack}>
          <Icon name="arrow-left" /> Về kết quả
        </Button>
      </div>

      <fieldset className="filter-pills">
        <legend className="visually-hidden">Bộ lọc câu hỏi</legend>
        {options.map((o) => (
          <label key={o.id} className={`pill${filter === o.id ? ' pill--selected' : ''}`}>
            <input
              type="radio"
              className="choice__input"
              name="review-filter"
              checked={filter === o.id}
              onChange={() => setFilter(o.id)}
            />
            <span>{o.label}</span>
          </label>
        ))}
      </fieldset>

      <div className="review-list" aria-live="polite">
        {visible.length === 0 && (
          <Card className="empty">
            {filter === 'wrong' ? 'Không có câu sai nào. Làm tốt lắm!' : 'Chưa có câu nào được gắn cờ.'}
          </Card>
        )}
        {visible.map((q) => {
          const result = results.find((r) => r.id === q.id);
          return (
            <Card key={q.id}>
              {result && (
                <div className="review-status">
                  <StatusTags result={result} />
                  {session.flags.includes(q.id) && (
                    <span className="tag tag--neutral">
                      <Icon name="flag" size={16} /> Đã gắn cờ
                    </span>
                  )}
                </div>
              )}
              <QuestionCard
                question={q}
                answer={session.answers[q.id]}
                onAnswer={() => undefined}
                review
              />
            </Card>
          );
        })}
      </div>
    </main>
  );
}
