import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../lib/auth.jsx';
import { useI18n } from '../lib/i18n.jsx';
import { api } from '../lib/api.js';
import { errorText } from '../lib/errors.js';
import { PATHS } from '../routes.js';
import { Avatar, Empty } from '../components/ui.jsx';
import { Check, Login } from '../components/icons.jsx';

export default function SsoAuthorize() {
  const [params] = useSearchParams();
  const { t, lang } = useI18n();
  const { user, accounts } = useAuth();
  const navigate = useNavigate();
  const appKey = params.get('app_key') || '';
  const redirectUri = params.get('redirect_uri') || '';
  const [app, setApp] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!appKey) {
      setError(errorText('invalid_app_key', lang));
      return;
    }
    api(`/sso/app?app_key=${encodeURIComponent(appKey)}`)
      .then((res) => setApp(res.app))
      .catch((err) => setError(errorText(err.message, lang)));
  }, [appKey, lang]);

  const approve = async () => {
    setBusy(true);
    setError('');
    try {
      const res = await api('/sso/approve', { method: 'POST', body: { app_key: appKey } });
      const target = new URL(redirectUri || window.location.origin);
      target.searchParams.set('code', res.code);
      target.searchParams.set('app_key', appKey);
      window.location.assign(target.toString());
    } catch (err) {
      setError(errorText(err.message, lang));
      setBusy(false);
    }
  };

  if (!appKey) {
    return (
      <div className="container narrow">
        <Empty text={t('رابط تسجيل الدخول غير صحيح.', 'This sign-in link is invalid.')} />
      </div>
    );
  }

  return (
    <div className="container narrow">
      <section className="card sso-card">
        <h2 style={{ marginTop: 0 }}>{t('تسجيل الدخول بحساب Zenon', 'Sign in with your Zenon account')}</h2>
        <p className="muted">
          {app ? (
            <>
              {t('التطبيق', 'Application')}: <strong>{app.name}</strong>
              {app.owner ? (
                <>
                  {' '}
                  · {t('المالك', 'Owner')}: <strong>@{app.owner.username}</strong>
                </>
              ) : null}
            </>
          ) : (
            t('جارٍ التحقق من التطبيق...', 'Verifying the application...')
          )}
        </p>

        {error ? <p className="error-text">{error}</p> : null}

        {user ? (
          <div className="stack" style={{ marginTop: 14 }}>
            <div className="row" style={{ gap: 12, alignItems: 'center' }}>
              <Avatar user={user} size={46} />
              <div>
                <strong>{user.name}</strong>
                <div className="small muted">@{user.username}</div>
              </div>
            </div>
            <button type="button" className="btn btn-primary" onClick={approve} disabled={busy}>
              <Check size={16} /> {t('المتابعة بهذا الحساب', 'Continue with this account')}
            </button>
            <Link to={PATHS.login} className="btn btn-ghost btn-sm">
              {t('استخدام حساب آخر', 'Use another account')}
            </Link>
          </div>
        ) : (
          <div className="stack" style={{ marginTop: 14 }}>
            <p className="small muted">
              {t(
                'اختر حساباً مسجلاً على هذا الجهاز أو سجّل الدخول بحساب Zenon.',
                'Choose an account saved on this device, or sign in with a Zenon account.'
              )}
            </p>
            {accounts.map((account) => (
              <button
                key={account.username}
                type="button"
                className="btn btn-soft"
                onClick={() => navigate(`${PATHS.login}?next=${encodeURIComponent(window.location.pathname + window.location.search)}`)}
              >
                <Avatar user={account} size={22} /> {account.name} <span className="muted small">@{account.username}</span>
              </button>
            ))}
            <Link to={`${PATHS.login}?next=${encodeURIComponent(window.location.pathname + window.location.search)}`} className="btn btn-primary">
              <Login size={16} /> {t('تسجيل الدخول', 'Sign in')}
            </Link>
            <Link to={PATHS.register} className="btn btn-ghost btn-sm">
              {t('إنشاء حساب جديد', 'Create a new account')}
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}
