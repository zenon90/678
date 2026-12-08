import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useI18n } from '../lib/i18n.jsx';
import { api } from '../lib/api.js';
import { errorText } from '../lib/errors.js';
import { signInWithProvider } from '../lib/firebase.js';
import { PATHS } from '../routes.js';
import { Apple, Check, Google } from '../components/icons.jsx';

export default function Forgot() {
  const { t, lang } = useI18n();
  const navigate = useNavigate();
  const [step, setStep] = useState('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [devCode, setDevCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const request = async (event) => {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await api('/auth/forgot/request', { method: 'POST', body: { email: email.trim() } });
      if (res.devCode) setDevCode(res.devCode);
      setStep('reset');
    } catch (err) {
      setError(errorText(err.message, lang));
    } finally {
      setBusy(false);
    }
  };

  const reset = async (event) => {
    event.preventDefault();
    setError('');
    if (password.length < 8) {
      setError(errorText('weak_password', lang));
      return;
    }
    setBusy(true);
    try {
      await api('/auth/forgot/reset', { method: 'POST', body: { email: email.trim(), code: code.trim(), password } });
      setDone(true);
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
      navigate(PATHS.profile(res.user.username));
    } catch (err) {
      setError(errorText(err.message || 'social_failed', lang));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container narrow">
      <div className="card auth-card">
        <h2>{t('نسيت كلمة المرور', 'Forgot password')}</h2>

        {done ? (
          <div className="stack">
            <p className="ok-text" style={{ margin: 0 }}>
              {t('تم تغيير كلمة المرور بنجاح.', 'Your password was changed.')}
            </p>
            <Link to={PATHS.login} className="btn btn-primary">
              {t('تسجيل الدخول', 'Sign in')}
            </Link>
          </div>
        ) : step === 'email' ? (
          <>
            <p className="muted small">
              {t('أدخل بريدك الإلكتروني لإرسال رمز إعادة التعيين.', 'Enter your email to receive a reset code.')}
            </p>
            <form className="stack" onSubmit={request}>
              <label className="field">
                <span className="label">{t('البريد الإلكتروني', 'Email')}</span>
                <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              </label>
              {error ? <p className="error-text">{error}</p> : null}
              <button type="submit" className="btn btn-primary" disabled={busy}>
                {busy ? t('جارٍ الإرسال...', 'Sending...') : t('إرسال رمز التحقق', 'Send code')}
              </button>
            </form>
            <div className="divider"><span>{t('سجّلت بجوجل أو آبل؟', 'Signed up with Google or Apple?')}</span></div>
            <div className="stack">
              <button type="button" className="btn btn-ghost" onClick={() => social('google')} disabled={busy}>
                <Google size={16} /> {t('اختر حساب جوجل على هذا الجهاز', 'Choose a Google account on this device')}
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => social('apple')} disabled={busy}>
                <Apple size={16} /> {t('اختر حساب آبل على هذا الجهاز', 'Choose an Apple account on this device')}
              </button>
              <p className="small muted" style={{ margin: 0 }}>
                {t('بعد اختيار الحساب يمكنك تعيين كلمة مرور جديدة من ملفك الشخصي.', 'After choosing the account you can set a new password from your profile.')}
              </p>
            </div>
          </>
        ) : (
          <>
            <p className="muted small">
              {t('أدخل الرمز المُرسل إلى', 'Enter the code sent to')} <strong>{email}</strong>
            </p>
            {devCode ? (
              <p className="ok-text small">
                {t('رمز التحقق (وضع التجربة):', 'Verification code (test mode):')} <strong>{devCode}</strong>
              </p>
            ) : null}
            <form className="stack" onSubmit={reset}>
              <label className="field">
                <span className="label">{t('رمز التحقق', 'Verification code')}</span>
                <input className="input" maxLength={6} value={code} onChange={(e) => setCode(e.target.value)} />
              </label>
              <label className="field">
                <span className="label">{t('كلمة المرور الجديدة', 'New password')}</span>
                <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
              </label>
              {error ? <p className="error-text">{error}</p> : null}
              <button type="submit" className="btn btn-primary" disabled={busy}>
                <Check size={15} /> {busy ? t('جارٍ الحفظ...', 'Saving...') : t('تعيين كلمة المرور', 'Set password')}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
