import { useState } from 'react';
import { useI18n } from '../lib/i18n.jsx';
import { api } from '../lib/api.js';
import { errorText } from '../lib/errors.js';
import { SOCIAL_LINKS } from '../components/Chrome.jsx';
import { Send } from '../components/icons.jsx';

export default function Contact() {
  const { t, lang } = useI18n();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (!name.trim() || !body.trim()) {
      setError(errorText('missing_fields', lang));
      return;
    }
    setBusy(true);
    try {
      await api('/contact', { method: 'POST', body: { name: name.trim(), email: email.trim(), body: body.trim() } });
      setDone(true);
      setName('');
      setEmail('');
      setBody('');
    } catch (err) {
      setError(errorText(err.message, lang));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container narrow">
      <div className="section-head">
        <h2>{t('تواصل مع المطور مباشرة', 'Contact the developer')}</h2>
        <span className="small muted">{t('اختر الوسيلة الأنسب لك', 'Pick whichever channel suits you')}</span>
      </div>

      <div className="grid social-grid">
        {SOCIAL_LINKS.map(({ key, label, url, Icon }) => (
          <a
            key={key}
            className="card social-card"
            href={url}
            target="_blank"
            rel="noreferrer noopener"
          >
            <span className="social-ico">
              <Icon size={22} />
            </span>
            <span>{label}</span>
          </a>
        ))}
      </div>

      <form className="card stack" onSubmit={submit} style={{ marginTop: 20 }}>
        <h3 style={{ margin: 0 }}>{t('أو أرسل رسالة من هنا', 'Or send a message here')}</h3>
        <label className="field">
          <span className="label">{t('الاسم', 'Name')}</span>
          <input className="input" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="field">
          <span className="label">{t('البريد الإلكتروني (اختياري)', 'Email (optional)')}</span>
          <input className="input" value={email} maxLength={120} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="field">
          <span className="label">{t('الرسالة', 'Message')}</span>
          <textarea className="textarea" rows={5} maxLength={1500} value={body} onChange={(e) => setBody(e.target.value)} />
        </label>
        {error ? <p className="error-text">{error}</p> : null}
        {done ? <p className="ok-text">{t('تم إرسال رسالتك بنجاح.', 'Your message was sent.')}</p> : null}
        <button type="submit" className="btn btn-primary" disabled={busy}>
          <Send size={15} /> {busy ? t('جارٍ الإرسال...', 'Sending...') : t('إرسال', 'Send')}
        </button>
      </form>
    </div>
  );
}
