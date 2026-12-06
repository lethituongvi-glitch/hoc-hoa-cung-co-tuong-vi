import { useMemo, useState } from 'react';
import { ExamFooter } from '../components/exam/ExamFooter';
import { ExamHeader } from '../components/exam/ExamHeader';
import { QuestionCard } from '../components/exam/QuestionCard';
import { QuestionNav } from '../components/exam/QuestionNav';
import { useAnswerKeys } from '../components/exam/useAnswerKeys';
import { Card } from '../components/ui/Card';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Dialog } from '../components/ui/Dialog';
import { isBackendConfigured } from '../features/backend/config';
import { EXAM_TITLE } from '../features/questions';
import { usePractice } from '../features/practice/usePractice';
import { isAnswered } from '../lib/answers';
import './app.css';

export function ExamScreen({ onExit }: { onExit: () => void }) {
  const { session, questions, dispatch } = usePractice();
  const [navOpen, setNavOpen] = useState(false);
  const [submitOpen, setSubmitOpen] = useState(false);

  const unanswered = useMemo(
    () => (session ? questions.filter((q) => !isAnswered(q, session.answers[q.id])).length : 0),
    [session, questions],
  );

  const goTo = (index: number) => dispatch({ type: 'goTo', index });

  useAnswerKeys((e) => {
    if (!session) return;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goTo(session.currentIndex - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      goTo(session.currentIndex + 1);
    }
  });

  if (!session) return null;
  const question = questions[session.currentIndex];
  if (!question) return null;
  const total = questions.length;
  const done = total - unanswered;

  const title = session.kind === 'retry' ? 'Làm lại các câu sai' : EXAM_TITLE;

  const nav = (
    <QuestionNav
      questions={questions}
      answers={session.answers}
      flags={session.flags}
      currentIndex={session.currentIndex}
      onSelect={(i) => {
        goTo(i);
        setNavOpen(false);
      }}
    />
  );

  return (
    <div className="exam-shell">
      <ExamHeader
        title={title}
        done={done}
        total={total}
        onExit={onExit}
        onOpenNav={() => setNavOpen(true)}
      />
      <div className="exam-layout">
        <main id="main" className="exam-main">
          <div className="visually-hidden" aria-live="polite" role="status">
            Câu {question.number}, phần {question.section}. Câu thứ {session.currentIndex + 1} trên {total}.
          </div>
          <Card>
            <QuestionCard
              key={question.id}
              question={question}
              answer={session.answers[question.id]}
              onAnswer={(value) => dispatch({ type: 'answer', id: question.id, value })}
              flagged={session.flags.includes(question.id)}
              onToggleFlag={() => dispatch({ type: 'toggleFlag', id: question.id })}
            />
          </Card>
          <p className="shortcut-hint">
            Phím tắt: ← → chuyển câu · A–D chọn đáp án · Đ/S (hoặc D/S) chọn Đúng/Sai
          </p>
        </main>
        <aside className="exam-aside" aria-label="Điều hướng câu hỏi">
          <Card>{nav}</Card>
        </aside>
      </div>
      <ExamFooter
        index={session.currentIndex}
        total={total}
        onPrev={() => goTo(session.currentIndex - 1)}
        onNext={() => goTo(session.currentIndex + 1)}
        onSubmit={() => setSubmitOpen(true)}
      />

      <Dialog open={navOpen} onClose={() => setNavOpen(false)} title="Danh sách câu" variant="drawer">
        {nav}
      </Dialog>
      <ConfirmDialog
        open={submitOpen}
        title="Nộp bài?"
        confirmLabel="Nộp bài"
        cancelLabel="Làm tiếp"
        onConfirm={() => {
          setSubmitOpen(false);
          dispatch({
            type: 'submit',
            now: Date.now(),
            upload: isBackendConfigured && session.kind !== 'retry',
          });
        }}
        onCancel={() => setSubmitOpen(false)}
      >
        {unanswered > 0 ? (
          <p>
            Bạn còn <strong>{unanswered} câu chưa làm</strong>. Sau khi nộp, bạn sẽ xem được đáp án và lời giải.
          </p>
        ) : (
          <p>Bạn đã làm hết các câu. Nộp bài để xem kết quả và lời giải.</p>
        )}
      </ConfirmDialog>
    </div>
  );
}
