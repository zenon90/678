import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth.jsx';
import { useI18n } from '../lib/i18n.jsx';
import { api } from '../lib/api.js';
import { errorText } from '../lib/errors.js';
import { signInWithProvider } from '../lib/firebase.js';
import { PATHS } from '../routes.js';
import { Avatar } from '../components/ui.jsx';
import { Apple, Google, Login as LoginIcon, User } from '../components/icons.jsx';

export default function Login() {
  const { t, lang } = useI18n();
  const { accounts, refresh, rememberDevice } = useAuth();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      await api('/auth/login', { method: 'POST', body: { identifier: identifier.trim(), password } });
      await refresh();
      navigate(PATHS.home, { replace: true });
    } catch (err) {
      setError(errorText(err.message, lang));
    } finally {
      setBusy(false);
    }
  };

  const social = async (provider) => {
    setError('');
    setBusy(true);
    try {
      const result = await signInWithProvider(provider);
      const res = await api('/auth/firebase', { method: 'POST', body: { idToken: result.idToken, provider } });
      if (res.needsSetup) {
        navigate(`${PATHS.register}?setup=${encodeURIComponent(res.setupToken)}&email=${encodeURIComponent(res.email || '')}`);
        return;
      }
      await refresh();
      navigate(PATHS.home, { replace: true });
    } catch (err) {
      setError(errorText(err.message || 'social_failed', lang));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container narrow">
      <div className="card auth-card">
        <h2>{t('تسجيل الدخول', 'Sign in')}</h2>
        <p className="muted small">{t('باسم المستخدم أو البريد الإلكتروني وكلمة المرور.', 'With your username or email and password.')}</p>

        {accounts.length ? (
          <div className="device-accounts">
            <span className="label">{t('حسابات هذا الجهاز', 'Accounts on this device')}</span>
            <div className="row wrap" style={{ gap: 8 }}>
              {accounts.map((account) => (
                <button
                  key={account.username}
                  type="button"
                  className="account-chip"
                  onClick={() => setIdentifier(account.username)}
                >
                  <Avatar user={account} size={26} />
                  <span>{account.username}</span>
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <form className="stack" onSubmit={submit}>
          <label className="field">
            <span className="label">{t('اسم المستخدم أو البريد', 'Username or email')}</span>
            <input className="input" value={identifier} onChange={(e) => setIdentifier(e.target.value)} autoComplete="username" />
          </label>
          <label className="field">
            <span className="label">{t('كلمة المرور', 'Password')}</span>
            <input
              className="input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />
          </label>
          {error ? <p className="error-text">{error}</p> : null}
          <button type="submit" className="btn btn-primary" disabled={busy}>
            <LoginIcon size={15} /> {busy ? t('جارٍ الدخول...', 'Signing in...') : t('دخول', 'Sign in')}
          </button>
        </form>

        <div className="divider"><span>{t('أو', 'or')}</span></div>

        <div className="stack">
          <button type="button" className="btn btn-ghost" onClick={() => social('google')} disabled={busy}>
            <Google size={16} /> {t('المتابعة بجوجل', 'Continue with Google')}
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => social('apple')} disabled={busy}>
            <Apple size={16} /> {t('المتابعة بآبل', 'Continue with Apple')}
          </button>
        </div>

        <div className="auth-links">
          <Link to={PATHS.forgot}>{t('نسيت كلمة المرور؟', 'Forgot password?')}</Link>
          <Link to={PATHS.register}>
            <User size={13} /> {t('إنشاء حساب جديد', 'Create a new account')}
          </Link>
        </div>
      </div>
    </div>
  );
}
