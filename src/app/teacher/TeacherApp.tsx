import { useCallback, useEffect, useState } from 'react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import {
  AuthError,
  getTeacherToken,
  listSubmissions,
  teacherSignOut,
} from '../../features/backend/api';
import { isBackendConfigured } from '../../features/backend/config';
import type { StoredSubmission } from '../../features/backend/mapping';
import { LoginForm } from './LoginForm';
import { SubmissionDetail } from './SubmissionDetail';
import { SubmissionList } from './SubmissionList';

type Load =
  | { state: 'loading' }
  | { state: 'error'; message: string }
  | { state: 'ready'; items: StoredSubmission[] };

export function TeacherApp() {
  const [signedIn, setSignedIn] = useState(() => getTeacherToken() !== null);
  const [load, setLoad] = useState<Load>({ state: 'loading' });
  const [openId, setOpenId] = useState<string | null>(null);

  const handleFailure = useCallback((err: unknown) => {
    if (err instanceof AuthError) {
      setSignedIn(false);
      return;
    }
    setLoad({ state: 'error', message: err instanceof Error ? err.message : 'Không tải được dữ liệu.' });
  }, []);

  const refresh = () => {
    setLoad({ state: 'loading' });
    listSubmissions().then((items) => setLoad({ state: 'ready', items }), handleFailure);
  };

  useEffect(() => {
    if (!signedIn || !isBackendConfigured) return;
    let cancelled = false;
    listSubmissions().then(
      (items) => {
        if (!cancelled) setLoad({ state: 'ready', items });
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

      {load.state === 'loading' && <p role="status">Đang tải bài nộp…</p>}
      {load.state === 'error' && (
        <Card className="stack" role="alert">
          <p>{load.message}</p>
          <div>
            <Button onClick={() => refresh()}>Thử lại</Button>
          </div>
        </Card>
      )}
      {load.state === 'ready' &&
        (opened ? (
          <SubmissionDetail
            key={opened.id}
            submission={opened}
            onBack={() => setOpenId(null)}
            onSaved={(updated) =>
              setLoad({
                state: 'ready',
                items: load.items.map((s) => (s.id === updated.id ? updated : s)),
              })
            }
          />
        ) : (
          <SubmissionList submissions={load.items} onOpen={setOpenId} />
        ))}
    </main>
  );
}
