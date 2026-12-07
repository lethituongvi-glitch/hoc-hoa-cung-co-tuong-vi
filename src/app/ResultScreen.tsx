import { useMemo, useState } from 'react';
import { SectionScoreCards } from '../components/exam/SectionScoreCards';
import { TopicStats } from '../components/exam/TopicStats';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Icon } from '../components/ui/Icon';
import { isBackendConfigured } from '../features/backend/config';
import { usePractice } from '../features/practice/usePractice';
import { formatNumber } from '../lib/format';
import { scoreSession } from '../lib/scoring';
import './app.css';

interface ResultScreenProps {
  onReview: () => void;
  onHome: () => void;
  onRetryStarted: () => void;
}

function SyncNotice() {
  const { session, retrySync } = usePractice();
  if (!session || session.kind === 'retry') return null;
  if (!isBackendConfigured) {
    return (
      <div className="banner" role="status">
        <Icon name="alert" />
        <p className="banner__text">
          Hệ thống chưa kết nối máy chủ nên bài của bạn <strong>chưa được gửi cho giáo viên</strong>. Hãy báo
          giáo viên.
        </p>
      </div>
    );
  }
  if (session.sync === 'synced') {
    return (
      <p className="verdict verdict--ok" role="status">
        <Icon name="check" /> Bài của bạn đã được gửi cho giáo viên.
      </p>
    );
  }
  if (session.sync === 'pending') {
    return (
      <p className="verdict verdict--pending" role="status">
        Đang gửi bài cho giáo viên…
      </p>
    );
  }
  return (
    <div className="banner" role="alert">
      <Icon name="alert" />
      <p className="banner__text">
        Chưa gửi được bài cho giáo viên (có thể do mất mạng). Bài vẫn được lưu trên máy này, hãy bấm gửi lại khi
        có mạng.
      </p>
      <Button onClick={retrySync}>Gửi lại</Button>
    </div>
  );
}

export function ResultScreen({ onReview, onHome, onRetryStarted }: ResultScreenProps) {
  const { session, exam, questions, dispatch } = usePractice();
  const [confirmNew, setConfirmNew] = useState(false);

  const score = useMemo(
    () => (session ? scoreSession(questions, session.answers) : null),
    [session, questions],
  );
  if (!session || !score) return null;

  const wrongIds = score.results.filter((r) => r.isWrong).map((r) => r.id);
  const { totals } = score;

  return (
    <>
      <main id="main" className="page">
        <div className="page__lead">
          <h1>Kết quả</h1>
          <p>
            {session.student.fullName} · Lớp {session.student.className}
          </p>
          <p>
            {session.kind === 'retry' ? 'Làm lại các câu sai' : (exam?.title ?? 'Đề cương')} · {questions.length} câu
          </p>
        </div>

        <SyncNotice />

        <Card className="stack">
          <h2>Tổng điểm</h2>
          <div className="score-grid">
            <div className="score-tile" data-total="auto">
              <span className="score-tile__label">Trắc nghiệm (Phần I–III)</span>
              <span className="score-tile__value">
                {formatNumber(totals.autoEarned)}/{formatNumber(totals.autoMax)}
              </span>
              <span className="score-tile__sub">tự động chấm</span>
            </div>
            <div className="score-tile" data-total="essay">
              <span className="score-tile__label">Tự luận (Phần IV)</span>
              <span className="score-tile__value">?/{formatNumber(totals.essayMax)}</span>
              <span className="score-tile__sub">Giáo viên sẽ chấm và nhập điểm sau</span>
            </div>
            <div className="score-tile" data-total="sum">
              <span className="score-tile__label">Tổng tạm tính</span>
              <span className="score-tile__value">
                {formatNumber(totals.total)}/{formatNumber(totals.max)}
              </span>
              <span className="score-tile__sub">chưa gồm điểm tự luận</span>
            </div>
          </div>
        </Card>

        <Card className="stack">
          <h2>Điểm theo từng phần</h2>
          <SectionScoreCards sections={score.sections} />
        </Card>

        <Card className="stack">
          <h2>Độ chính xác theo chủ đề</h2>
          <TopicStats stats={score.topics} />
        </Card>

        <div className="result-actions">
          <Button variant="primary" onClick={onReview}>
            Xem lại câu đúng, câu sai
          </Button>
          <Button
            disabled={wrongIds.length === 0}
            onClick={() => {
              dispatch({
                type: 'start',
                id: crypto.randomUUID(),
                examId: session.examId,
                student: session.student,
                questionIds: wrongIds,
                kind: 'retry',
                now: Date.now(),
              });
              onRetryStarted();
            }}
          >
            Làm lại các câu sai ({wrongIds.length})
          </Button>
          <Button onClick={() => setConfirmNew(true)}>Làm bài mới</Button>
          <Button variant="ghost" onClick={onHome}>
            Về trang đầu
          </Button>
        </div>
      </main>

      <ConfirmDialog
        open={confirmNew}
        title="Làm bài mới?"
        confirmLabel="Xoá kết quả và làm mới"
        danger
        onConfirm={() => {
          setConfirmNew(false);
          dispatch({ type: 'reset' });
          onHome();
        }}
        onCancel={() => setConfirmNew(false)}
      >
        Kết quả trên máy này sẽ bị xoá. Bài đã gửi cho giáo viên vẫn được giữ. Thao tác này không thể hoàn tác.
      </ConfirmDialog>
    </>
  );
}
