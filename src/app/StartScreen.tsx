import { useId, useMemo, useState } from 'react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Icon } from '../components/ui/Icon';
import { ProgressBar } from '../components/ui/ProgressBar';
import {
  SECTION_LABELS,
  SECTION_ORDER,
  countBySection,
  filterQuestions,
  topicLabel,
  type SectionId,
  type TopicId,
} from '../features/questions';
import type { ExamSet } from '../features/exams/types';
import { usePractice } from '../features/practice/usePractice';
import { isAnswered } from '../lib/answers';
import {
  hasErrors,
  normalizeClass,
  normalizeName,
  validateStudent,
  type StudentErrors,
} from '../lib/student';
import { loadLastStudent, saveLastStudent } from '../features/practice/storage';
import './app.css';

type Mode = 'all' | 'custom';

function toggle<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}

interface StartScreenProps {
  onResume: () => void;
  onViewResult: () => void;
  onStarted: () => void;
}

export function StartScreen(props: StartScreenProps) {
  const { activeExam } = usePractice();
  // key: khi bộ đề vừa tải xong thì dựng lại form với danh sách chủ đề của bộ đề đó
  return <StartForm key={activeExam?.id ?? 'loading'} exam={activeExam} {...props} />;
}

function StartForm({
  exam,
  onResume,
  onViewResult,
  onStarted,
}: StartScreenProps & { exam: ExamSet | null }) {
  const { session, questions, dispatch, notice, dismissNotice, storageAvailable, examError, retryExamLoad } =
    usePractice();
  const examQuestions = useMemo(() => exam?.questions ?? [], [exam]);
  const topicOrder = useMemo(() => [...new Set(examQuestions.map((q) => q.topic))], [examQuestions]);
  const [mode, setMode] = useState<Mode>('all');
  const [sections, setSections] = useState<SectionId[]>(SECTION_ORDER);
  const [topics, setTopics] = useState<TopicId[]>(topicOrder);
  const [confirm, setConfirm] = useState<'start' | 'reset' | null>(null);
  const [last] = useState(loadLastStudent);
  const [fullName, setFullName] = useState(last?.fullName ?? '');
  const [className, setClassName] = useState(last?.className ?? '');
  const [errors, setErrors] = useState<StudentErrors>({});
  const nameId = useId();
  const classId = useId();

  const sectionCounts = useMemo(() => countBySection(examQuestions), [examQuestions]);
  const topicCounts = useMemo(() => {
    const counts: Record<TopicId, number> = {};
    for (const t of topicOrder) counts[t] = examQuestions.filter((q) => q.topic === t).length;
    return counts;
  }, [topicOrder, examQuestions]);

  const selected = useMemo(
    () => (mode === 'all' ? examQuestions : filterQuestions(examQuestions, sections, topics)),
    [mode, examQuestions, sections, topics],
  );

  const inProgress = session?.status === 'in_progress' ? session : null;
  const submitted = session?.status === 'submitted' ? session : null;
  const doneCount = inProgress
    ? questions.filter((q) => isAnswered(q, inProgress.answers[q.id])).length
    : 0;

  const begin = () => {
    const student = { fullName: normalizeName(fullName), className: normalizeClass(className) };
    if (!exam) return;
    saveLastStudent(student);
    dispatch({
      type: 'start',
      id: crypto.randomUUID(),
      examId: exam.id,
      student,
      questionIds: selected.map((q) => q.id),
      kind: mode,
      now: Date.now(),
    });
    setConfirm(null);
    onStarted();
  };

  const requestStart = () => {
    const found = validateStudent(fullName, className);
    setErrors(found);
    if (hasErrors(found)) return;
    if (selected.length === 0) return;
    if (session) setConfirm('start');
    else begin();
  };

  return (
    <>
      <div className="app-bar">
        <div className="app-bar__inner">StudyHub · Luyện tập Hóa học</div>
      </div>
      <main id="main" className="page">
        <div className="page__lead">
          <h1>{exam?.title ?? 'Luyện tập Hóa học'}</h1>
          <p>
            {exam ? `${exam.year ? `${exam.year} · ` : ''}${examQuestions.length} câu · ` : ''}
            Bài làm tự lưu trên trình duyệt này
          </p>
        </div>

        {notice && (
          <div className="banner" role="status">
            <Icon name="alert" />
            <p className="banner__text">{notice}</p>
            <Button variant="ghost" onClick={dismissNotice}>
              Đã hiểu
            </Button>
          </div>
        )}
        {!storageAvailable && (
          <div className="banner" role="status">
            <Icon name="alert" />
            <p className="banner__text">
              Trình duyệt đang chặn lưu trữ nên tiến độ sẽ mất khi tải lại trang.
            </p>
          </div>
        )}

        {inProgress && (
          <Card className="stack" aria-label="Bài đang làm dở">
            <h2>Bài đang làm dở</h2>
            <p>
              Bạn đã làm {doneCount}/{questions.length} câu
              {inProgress.kind === 'retry' ? ' (làm lại các câu sai)' : ''}.
            </p>
            <ProgressBar value={doneCount} max={questions.length} label="Tiến độ bài đang làm" />
            <div className="row">
              <Button variant="primary" onClick={onResume}>
                Tiếp tục
              </Button>
              <Button onClick={() => setConfirm('reset')}>Làm lại từ đầu</Button>
            </div>
          </Card>
        )}

        {submitted && (
          <Card className="stack" aria-label="Bài đã nộp">
            <h2>Bạn đã nộp bài gần nhất</h2>
            <div className="row">
              <Button variant="primary" onClick={onViewResult}>
                Xem kết quả
              </Button>
              <Button onClick={() => setConfirm('reset')}>Làm lại từ đầu</Button>
            </div>
          </Card>
        )}

        {!exam ? (
          <Card className="stack" role={examError ? 'alert' : 'status'}>
            {examError ? (
              <>
                <p>{examError}</p>
                <div>
                  <Button variant="primary" onClick={retryExamLoad}>
                    Thử lại
                  </Button>
                </div>
              </>
            ) : (
              <p>Đang tải đề…</p>
            )}
          </Card>
        ) : (
          <>
        <Card className="stack">
          <h2>Cấu trúc đề</h2>
          <ul className="count-list">
            {SECTION_ORDER.filter((id) => sectionCounts[id] > 0).map((id) => (
              <li key={id}>
                <strong>{sectionCounts[id]} câu</strong>
                <span>{SECTION_LABELS[id]}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="stack">
          <h2>Bắt đầu luyện tập</h2>
          <fieldset className="filter-group student-form">
            <legend>Thông tin học sinh (bắt buộc)</legend>
            <div className="field">
              <label htmlFor={nameId} className="field-label">
                Họ và tên
              </label>
              <input
                id={nameId}
                className={`input${errors.fullName ? ' input--invalid' : ''}`}
                type="text"
                autoComplete="name"
                placeholder="Ví dụ: Lê Thị Tường Vi"
                value={fullName}
                aria-invalid={errors.fullName !== undefined}
                aria-describedby={errors.fullName ? `${nameId}-err` : undefined}
                onChange={(e) => setFullName(e.target.value)}
              />
              {errors.fullName && (
                <p id={`${nameId}-err`} className="hint hint--error" role="alert">
                  <Icon name="alert" size={16} /> {errors.fullName}
                </p>
              )}
            </div>
            <div className="field">
              <label htmlFor={classId} className="field-label">
                Lớp
              </label>
              <input
                id={classId}
                className={`input input--short${errors.className ? ' input--invalid' : ''}`}
                type="text"
                autoComplete="off"
                placeholder="Ví dụ: 12A2"
                value={className}
                aria-invalid={errors.className !== undefined}
                aria-describedby={errors.className ? `${classId}-err` : undefined}
                onChange={(e) => setClassName(e.target.value)}
              />
              {errors.className && (
                <p id={`${classId}-err`} className="hint hint--error" role="alert">
                  <Icon name="alert" size={16} /> {errors.className}
                </p>
              )}
            </div>
          </fieldset>
          <fieldset className="mode-options">
            <legend className="visually-hidden">Chế độ làm bài</legend>
            <label className="mode-option">
              <input
                type="radio"
                name="mode"
                value="all"
                checked={mode === 'all'}
                onChange={() => setMode('all')}
              />
              <strong>Làm toàn bộ</strong>
              <span>Đủ {examQuestions.length} câu của đề cương</span>
            </label>
            <label className="mode-option">
              <input
                type="radio"
                name="mode"
                value="custom"
                checked={mode === 'custom'}
                onChange={() => setMode('custom')}
              />
              <strong>Chọn phần/chủ đề</strong>
              <span>Chỉ ôn những phần hoặc chủ đề bạn chọn</span>
            </label>
          </fieldset>

          {mode === 'custom' && (
            <div className="stack">
              <fieldset className="filter-group">
                <legend>Phần</legend>
                {SECTION_ORDER.filter((id) => sectionCounts[id] > 0).map((id) => (
                  <label key={id} className="check">
                    <input
                      type="checkbox"
                      checked={sections.includes(id)}
                      onChange={() => setSections((s) => toggle(s, id))}
                    />
                    <span>
                      {SECTION_LABELS[id]} ({sectionCounts[id]} câu)
                    </span>
                  </label>
                ))}
              </fieldset>
              <fieldset className="filter-group">
                <legend>Chủ đề</legend>
                {topicOrder.map((id) => (
                  <label key={id} className="check">
                    <input
                      type="checkbox"
                      checked={topics.includes(id)}
                      onChange={() => setTopics((t) => toggle(t, id))}
                    />
                    <span>
                      {topicLabel(id)} ({topicCounts[id]} câu)
                    </span>
                  </label>
                ))}
              </fieldset>
            </div>
          )}

          <p role="status" aria-live="polite">
            <strong>Đã chọn {selected.length} câu.</strong>
            {selected.length === 0 && ' Hãy chọn ít nhất một phần và một chủ đề.'}
          </p>
          <div>
            <Button variant="primary" disabled={selected.length === 0} onClick={requestStart}>
              Bắt đầu
            </Button>
          </div>
        </Card>
          </>
        )}
      </main>

      <ConfirmDialog
        open={confirm === 'start'}
        title="Bắt đầu bài mới?"
        confirmLabel="Bắt đầu bài mới"
        danger
        onConfirm={begin}
        onCancel={() => setConfirm(null)}
      >
        Bài hiện tại (kể cả bài đã nộp) sẽ bị thay thế bằng bài mới.
      </ConfirmDialog>
      <ConfirmDialog
        open={confirm === 'reset'}
        title="Làm lại từ đầu?"
        confirmLabel="Xoá và làm lại"
        danger
        onConfirm={() => {
          dispatch({ type: 'reset' });
          setConfirm(null);
        }}
        onCancel={() => setConfirm(null)}
      >
        Toàn bộ đáp án, câu gắn cờ và kết quả đã lưu sẽ bị xoá. Thao tác này không thể hoàn tác.
      </ConfirmDialog>
    </>
  );
}
