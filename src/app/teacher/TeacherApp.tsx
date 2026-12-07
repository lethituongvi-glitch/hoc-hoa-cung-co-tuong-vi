import { useCallback, useEffect, useState } from 'react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import {
  AuthError,
  getTeacherToken,
  listExamSets,
  listSubmissions,
  teacherSignOut,
} from '../../features/backend/api';
import { isBackendConfigured } from '../../features/backend/config';
import type { StoredSubmission } from '../../features/backend/mapping';
import { BUILTIN_EXAM } from '../../features/exams/builtin';
import type { ExamRecord } from '../../features/exams/types';
import { ExamManager } from './ExamManager';
import { LoginForm } from './LoginForm';
import { SubmissionDetail } from './SubmissionDetail';
import { SubmissionList } from './SubmissionList';

type Data = { items: StoredSubmission[]; exams: ExamRecord[] };
type Load =
  | { state: 'loading' }
  | { state: 'error'; message: string }
  | ({ state: 'ready' } & Data);

type Tab = 'submissions' | 'exams';

/** Tải bộ đề trước để biết cách chấm từng bài nộp, rồi tải bài nộp. */
async function fetchAll(): Promise<Data> {
  const exams = await listExamSets();
  const items = await listSubmissions(exams.map((r) => r.exam));
  return { items, exams };
}

export function TeacherApp() {
  const [signedIn, setSignedIn] = useState(() => getTeacherToken() !== null);
  const [load, setLoad] = useState<Load>({ state: 'loading' });
  const [openId, setOpenId] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('submissions');

  const handleFailure = useCallback((err: unknown) => {
    if (err instanceof AuthError) {
      setSignedIn(false);
      return;
    }
    setLoad({ state: 'error', message: err instanceof Error ? err.message : 'Không tải được dữ liệu.' });
  }, []);

  const refresh = () => {
    setLoad({ state: 'loading' });
    fetchAll().then((data) => setLoad({ state: 'ready', ...data }), handleFailure);
  };

  /** Tải lại không đổi sang màn hình "đang tải" (giữ nguyên phần xem trước đang mở). */
  const reloadQuietly = useCallback(async () => {
    const data = await fetchAll();
    setLoad({ state: 'ready', ...data });
  }, []);

  useEffect(() => {
    if (!signedIn || !isBackendConfigured) return;
    let cancelled = false;
    fetchAll().then(
      (data) => {
        if (!cancelled) setLoad({ state: 'ready', ...data });
      },
      (err: unknown) => {
        if (!cancelled) handleFailure(err);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [signedIn, handleFailure]);

  if (!isBackendConfigured) {
    return (
      <main id="main" className="page">
        <h1>Trang giáo viên</h1>
        <Card className="stack">
          <p>
            Chưa cấu hình máy chủ. Tạo file <strong>.env.local</strong> với <code>VITE_SUPABASE_URL</code> và{' '}
            <code>VITE_SUPABASE_ANON_KEY</code> (xem README), rồi chạy lại.
          </p>
        </Card>
      </main>
    );
  }

  if (!signedIn) return <LoginForm onSignedIn={() => setSignedIn(true)} />;

  const opened =
    load.state === 'ready' && openId ? load.items.find((s) => s.id === openId) : undefined;
  const examTitles: Record<string, string> =
    load.state === 'ready'
      ? Object.fromEntries([[BUILTIN_EXAM.id, BUILTIN_EXAM.title], ...load.exams.map((r) => [r.exam.id, r.exam.title])])
      : {};

  return (
    <main id="main" className="teacher-wrap">
      <div className="row">
        <h1>Trang giáo viên</h1>
        <Button onClick={() => refresh()}>Tải lại</Button>
        <Button
          variant="ghost"
          onClick={() => {
            teacherSignOut();
            setSignedIn(false);
            setOpenId(null);
          }}
        >
          Đăng xuất
        </Button>
      </div>

      {!opened && (
        <div className="tabs" role="tablist" aria-label="Chức năng">
          <button
            type="button"
            role="tab"
            id="tab-submissions"
            aria-selected={tab === 'submissions'}
            aria-controls="panel-main"
            className="tab"
            onClick={() => setTab('submissions')}
          >
            Bài nộp
          </button>
          <button
            type="button"
            role="tab"
            id="tab-exams"
            aria-selected={tab === 'exams'}
            aria-controls="panel-main"
            className="tab"
            onClick={() => setTab('exams')}
          >
            Bộ đề
          </button>
        </div>
      )}

      {load.state === 'loading' && <p role="status">Đang tải dữ liệu…</p>}
      {load.state === 'error' && (
        <Card className="stack" role="alert">
          <p>{load.message}</p>
          <div>
            <Button onClick={() => refresh()}>Thử lại</Button>
          </div>
        </Card>
      )}
      {load.state === 'ready' && (
        <div id="panel-main" role="tabpanel" aria-labelledby={tab === 'exams' ? 'tab-exams' : 'tab-submissions'}>
          {opened ? (
            <SubmissionDetail
              key={opened.id}
              submission={opened}
              onBack={() => setOpenId(null)}
              onSaved={(updated) =>
                setLoad({
                  ...load,
                  items: load.items.map((s) => (s.id === updated.id ? updated : s)),
                })
              }
            />
          ) : tab === 'exams' ? (
            <ExamManager
              records={load.exams}
              submissions={load.items}
              onChanged={reloadQuietly}
              onAuthExpired={() => setSignedIn(false)}
            />
          ) : (
            <SubmissionList submissions={load.items} examTitles={examTitles} onOpen={setOpenId} />
          )}
        </div>
      )}
    </main>
  );
}
