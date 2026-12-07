import { useCallback, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react';
import { fetchActiveExam, uploadSubmission } from '../backend/api';
import { isBackendConfigured } from '../backend/config';
import { BUILTIN_EXAM } from '../exams/builtin';
import { cacheExam, lastActiveExam, rememberActiveExam, resolveExamIndex } from '../exams/registry';
import type { ExamSet } from '../exams/types';
import type { Question } from '../questions/types';
import { PracticeContext } from './context';
import { practiceReducer } from './reducer';
import { isStorageAvailable, loadSession, saveSession } from './storage';

const EXAM_LOAD_TIMEOUT_MS = 8000;

export function PracticeProvider({ children }: { children: ReactNode }) {
  const [initial] = useState(loadSession);
  const [storageAvailable] = useState(isStorageAvailable);
  const [session, dispatch] = useReducer(practiceReducer, initial.session);
  const [notice, setNotice] = useState<string | null>(initial.notice);
  const inFlight = useRef<string | null>(null);

  // Chưa cấu hình máy chủ: dùng đề có sẵn ngay. Có máy chủ: hỏi xem giáo viên đang mở đề nào.
  const [activeExam, setActiveExam] = useState<ExamSet | null>(isBackendConfigured ? null : BUILTIN_EXAM);
  const [examError, setExamError] = useState<string | null>(null);
  const [loadTick, setLoadTick] = useState(0);

  useEffect(() => {
    if (!isBackendConfigured) return;
    let cancelled = false;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), EXAM_LOAD_TIMEOUT_MS);
    fetchActiveExam(controller.signal).then(
      (exam) => {
        clearTimeout(timer);
        if (cancelled) return;
        const chosen = exam ?? BUILTIN_EXAM;
        cacheExam(chosen);
        rememberActiveExam(chosen.id);
        setActiveExam(chosen);
        setExamError(null);
      },
      () => {
        clearTimeout(timer);
        if (cancelled) return;
        // Mất mạng: dùng đề mở gần nhất đã lưu trên máy (nếu có), tránh làm nhầm đề.
        const remembered = lastActiveExam();
        if (remembered) {
          setActiveExam(remembered);
          setExamError(null);
        } else {
          setExamError('Không tải được đề. Kiểm tra kết nối mạng rồi thử lại.');
        }
      },
    );
    return () => {
      cancelled = true;
      clearTimeout(timer);
      controller.abort();
    };
  }, [loadTick]);

  const retryExamLoad = useCallback(() => {
    setExamError(null);
    setLoadTick((n) => n + 1);
  }, []);

  useEffect(() => {
    saveSession(session);
  }, [session]);

  // Bài vừa nộp ở trạng thái "pending" thì gửi lên server (mỗi mã bài chỉ gửi một lượt tại một thời điểm).
  useEffect(() => {
    if (!session || session.status !== 'submitted' || session.sync !== 'pending') return;
    if (inFlight.current === session.id) return;
    inFlight.current = session.id;
    uploadSubmission(session).then(
      () => {
        inFlight.current = null;
        dispatch({ type: 'setSync', sync: 'synced' });
      },
      () => {
        inFlight.current = null;
        dispatch({ type: 'setSync', sync: 'failed' });
      },
    );
  }, [session]);

  const examId = session?.examId;
  const sessionIndex = useMemo(() => (examId ? resolveExamIndex(examId) : undefined), [examId]);

  const questions = useMemo<Question[]>(
    () =>
      (session?.questionIds ?? [])
        .map((id) => sessionIndex?.byId.get(id))
        .filter((q): q is Question => q !== undefined),
    [session?.questionIds, sessionIndex],
  );

  const dismissNotice = useCallback(() => setNotice(null), []);
  const retrySync = useCallback(() => dispatch({ type: 'setSync', sync: 'pending' }), []);

  const value = useMemo(
    () => ({
      session,
      exam: sessionIndex?.exam ?? null,
      activeExam,
      examError,
      retryExamLoad,
      questions,
      dispatch,
      notice,
      dismissNotice,
      storageAvailable,
      retrySync,
    }),
    [session, sessionIndex, activeExam, examError, retryExamLoad, questions, notice, dismissNotice, storageAvailable, retrySync],
  );

  return <PracticeContext.Provider value={value}>{children}</PracticeContext.Provider>;
}
