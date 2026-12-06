import { useCallback, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react';
import { uploadSubmission } from '../backend/api';
import { questionById } from '../questions';
import type { Question } from '../questions/types';
import { PracticeContext } from './context';
import { practiceReducer } from './reducer';
import { isStorageAvailable, loadSession, saveSession } from './storage';

export function PracticeProvider({ children }: { children: ReactNode }) {
  const [initial] = useState(loadSession);
  const [storageAvailable] = useState(isStorageAvailable);
  const [session, dispatch] = useReducer(practiceReducer, initial.session);
  const [notice, setNotice] = useState<string | null>(initial.notice);
  const inFlight = useRef<string | null>(null);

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

  const questions = useMemo<Question[]>(
    () =>
      (session?.questionIds ?? [])
        .map((id) => questionById.get(id))
        .filter((q): q is Question => q !== undefined),
    [session?.questionIds],
  );

  const dismissNotice = useCallback(() => setNotice(null), []);
  const retrySync = useCallback(() => dispatch({ type: 'setSync', sync: 'pending' }), []);

  const value = useMemo(
    () => ({ session, questions, dispatch, notice, dismissNotice, storageAvailable, retrySync }),
    [session, questions, notice, dismissNotice, storageAvailable, retrySync],
  );

  return <PracticeContext.Provider value={value}>{children}</PracticeContext.Provider>;
}
