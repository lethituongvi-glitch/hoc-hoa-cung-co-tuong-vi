import { useId, useState, type FormEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Icon } from '../../components/ui/Icon';
import { teacherSignIn } from '../../features/backend/api';

export function LoginForm({ onSignedIn }: { onSignedIn: () => void }) {
  const emailId = useId();
  const passId = useId();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await teacherSignIn(email.trim(), password);
      onSignedIn();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không đăng nhập được.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main id="main" className="page">
      <h1>Giáo viên đăng nhập</h1>
      <Card>
        <form className="stack" onSubmit={submit}>
          <div className="field">
            <label htmlFor={emailId} className="field-label">
              Email
            </label>
            <input
              id={emailId}
              className="input"
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor={passId} className="field-label">
              Mật khẩu
            </label>
            <input
              id={passId}
              className="input"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          {error && (
            <p className="hint hint--error" role="alert">
              <Icon name="alert" size={16} /> {error}
            </p>
          )}
          <div>
            <Button type="submit" variant="primary" disabled={busy}>
              {busy ? 'Đang đăng nhập…' : 'Đăng nhập'}
            </Button>
          </div>
        </form>
      </Card>
    </main>
  );
}
