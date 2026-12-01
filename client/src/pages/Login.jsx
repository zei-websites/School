import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useMeta } from '../context/MetaContext.jsx';
import Field from '../components/ui/Field.jsx';
import Button from '../components/ui/Button.jsx';

export default function Login() {
  const { user, login } = useAuth();
  const { settings } = useMeta();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to="/" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try { await login(email.trim(), password); } catch (err) { setError(err.message); } finally { setBusy(false); }
  };
  return (
    <div className="login-wrap">
      <form className="login-card" onSubmit={submit}>
        <div className="brand-logo">S</div>
        <div>
          <h1>Welcome back</h1>
          <p className="muted">{settings?.schoolName || 'School Management System'}. Sign in to continue.</p>
        </div>
        <Field label="Email"><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required autoFocus /></Field>
        <Field label="Password"><input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required /></Field>
        {error && <div className="alert error">{error}</div>}
        <Button type="submit" disabled={busy}>{busy ? 'Signing in...' : 'Sign in'}</Button>
      </form>
    </div>
  );
}
