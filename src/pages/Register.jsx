import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../lib/auth.jsx';
import { useI18n } from '../lib/i18n.jsx';
import { api } from '../lib/api.js';
import { errorText } from '../lib/errors.js';
import { signInWithProvider } from '../lib/firebase.js';
import { PATHS } from '../routes.js';
import { Apple, Check, Google } from '../components/icons.jsx';

const USERNAME_RE = /^[A-Za-z_]{3,15}$/;

export default function Register() {
  const { t, lang } = useI18n();
  const { refresh } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const setupToken = params.get('setup') || '';
  const prefilledEmail = params.get('email') || '';

  const [step, setStep] = useState(setupToken ? 'finish' : 'email');
  const [email, setEmail] = useState(prefilledEmail);
  const [code, setCode] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [devCode, setDevCode] = useState('');

  const requestCode = async (event) => {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await api('/auth/register/request-code', { method: 'POST', body: { email: email.trim() } });
      if (res.devCode) setDevCode(res.devCode);
      setStep('verify');
    } catch (err) {
      setError(errorText(err.message, lang));
    } finally {
      setBusy(false);
    }
  };

  const validate = () => {
    if (!USERNAME_RE.test(username)) return errorText('invalid_username', lang);
    if (password.length < 8) return errorText('weak_password', lang);
    return '';
  };

  const verify = async (event) => {
    event.preventDefault();
    const problem = validate();
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    setError('');
    try {
      await api('/auth/register/verify', {
        method: 'POST',
        body: { email: email.trim(), code: code.trim(), username, password }
      });
      await refresh();
      navigate(PATHS.home, { replace: true });
    } catch (err) {
      setError(errorText(err.message, lang));
    } finally {
      setBusy(false);
    }
  };

  const finishSocial = async (event) => {
    event.preventDefault();
    const problem = validate();
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    setError('');
    try {
      await api('/auth/firebase/complete', { method: 'POST', body: { setupToken, username, password } });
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
        <h2>{t('إنشاء حساب', 'Create account')}</h2>

        {step === 'email' ? (
          <>
            <p className="muted small">
              {t('أدخل بريدك الإلكتروني وسنرسل لك رمز تحقق.', 'Enter your email and we will send a verification code.')}
            </p>
            <form className="stack" onSubmit={requestCode}>
              <label className="field">
                <span className="label">{t('البريد الإلكتروني', 'Email')}</span>
                <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
              </label>
              {error ? <p className="error-text">{error}</p> : null}
              <button type="submit" className="btn btn-primary" disabled={busy}>
                {busy ? t('جارٍ الإرسال...', 'Sending...') : t('إرسال رمز التحقق', 'Send verification code')}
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
          </>
        ) : null}

        {step === 'verify' ? (
          <>
            <p className="muted small">
              {t('أدخل الرمز المُرسل إلى', 'Enter the code sent to')} <strong>{email}</strong>
            </p>
            {devCode ? (
              <p className="ok-text small">
                {t('رمز التحقق (وضع التجربة):', 'Verification code (test mode):')} <strong>{devCode}</strong>
              </p>
            ) : null}
            <form className="stack" onSubmit={verify}>
              <label className="field">
                <span className="label">{t('رمز التحقق', 'Verification code')}</span>
                <input className="input" value={code} maxLength={6} onChange={(e) => setCode(e.target.value)} />
              </label>
              <label className="field">
                <span className="label">{t('اسم المستخدم (حتى 15 حرفاً إنجليزياً)', 'Username (up to 15 English characters)')}</span>
                <input className="input" value={username} maxLength={15} onChange={(e) => setUsername(e.target.value)} />
              </label>
              <label className="field">
                <span className="label">{t('كلمة المرور', 'Password')}</span>
                <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
              </label>
              {error ? <p className="error-text">{error}</p> : null}
              <button type="submit" className="btn btn-primary" disabled={busy}>
                <Check size={15} /> {busy ? t('جارٍ الإنشاء...', 'Creating...') : t('إنشاء الحساب', 'Create account')}
              </button>
            </form>
          </>
        ) : null}

        {step === 'finish' ? (
          <>
            <p className="muted small">
              {t('أكمل بياناتك لإنشاء الحساب.', 'Finish your details to create the account.')} {prefilledEmail ? `(${prefilledEmail})` : ''}
            </p>
            <form className="stack" onSubmit={finishSocial}>
              <label className="field">
                <span className="label">{t('اسم المستخدم (حتى 15 حرفاً إنجليزياً)', 'Username (up to 15 English characters)')}</span>
                <input className="input" value={username} maxLength={15} onChange={(e) => setUsername(e.target.value)} />
              </label>
              <label className="field">
                <span className="label">{t('كلمة المرور', 'Password')}</span>
                <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
              </label>
              {error ? <p className="error-text">{error}</p> : null}
              <button type="submit" className="btn btn-primary" disabled={busy}>
                {busy ? t('جارٍ الإنشاء...', 'Creating...') : t('إنشاء الحساب', 'Create account')}
              </button>
            </form>
          </>
        ) : null}

        <div className="auth-links">
          <Link to={PATHS.login}>{t('لديك حساب؟ سجّل الدخول', 'Already have an account? Sign in')}</Link>
        </div>
      </div>
    </div>
  );
}
