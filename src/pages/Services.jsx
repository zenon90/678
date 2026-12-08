import { useState } from 'react';
import { useI18n } from '../lib/i18n.jsx';
import { api } from '../lib/api.js';
import { errorText } from '../lib/errors.js';
import { Modal } from '../components/ui.jsx';
import { Chat, Globe, Sparkles } from '../components/icons.jsx';

const SERVICES = [
  {
    key: 'apps',
    Icon: Sparkles,
    title: ['تطبيقات هاتف', 'Mobile apps'],
    desc: [
      'تطبيقات أندرويد بأداء عالٍ وواجهات نظيفة، مع ملف APK جاهز للتثبيت.',
      'High performance Android apps with clean interfaces and a ready APK.'
    ]
  },
  {
    key: 'websites',
    Icon: Globe,
    title: ['مواقع إلكترونية', 'Websites'],
    desc: [
      'مواقع سريعة ومتجاوبة، بصفحات منظمة وتجربة استخدام مريحة.',
      'Fast responsive websites with organised pages and a smooth experience.'
    ]
  },
  {
    key: 'bots',
    Icon: Chat,
    title: ['بوتات واتساب وتليجرام وديسكورد', 'WhatsApp, Telegram and Discord bots'],
    desc: [
      'بوتات أتمتة وخدمة عملاء وربط واجهات برمجية، تعمل باستمرار.',
      'Automation, support and API bots that run reliably.'
    ]
  }
];

export default function Services() {
  const { t, lang } = useI18n();
  const [active, setActive] = useState(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const open = (service) => {
    setActive(service);
    setName('');
    setDescription('');
    setError('');
    setDone(false);
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!name.trim() || !description.trim()) {
      setError(errorText('missing_fields', lang));
      return;
    }
    setBusy(true);
    try {
      await api('/requests', { method: 'POST', body: { service: active.key, name: name.trim(), description: description.trim() } });
      setDone(true);
    } catch (err) {
      setError(errorText(err.message, lang));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container narrow">
      <div className="section-head">
        <h2>{t('الخدمات', 'Services')}</h2>
        <span className="small muted">{t('اختر الخدمة وأرسل تفاصيل مشروعك', 'Pick a service and send your project details')}</span>
      </div>

      <div className="grid services-grid">
        {SERVICES.map(({ key, Icon, title, desc }) => (
          <article key={key} className="card service-card">
            <span className="card-ico">
              <Icon />
            </span>
            <h3>{t(title[0], title[1])}</h3>
            <p className="muted small">{t(desc[0], desc[1])}</p>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => open({ key, title, desc, Icon })}>
              {t('اطلب الآن', 'Order now')}
            </button>
          </article>
        ))}
      </div>

      {active ? (
        <Modal title={`${t('طلب خدمة', 'Request service')} · ${t(active.title[0], active.title[1])}`} onClose={() => setActive(null)}>
          {done ? (
            <div className="stack">
              <p style={{ margin: 0 }}>{t('تم إرسال طلبك إلى المطور بنجاح.', 'Your request was sent to the developer.')}</p>
              <button type="button" className="btn btn-primary" onClick={() => setActive(null)}>
                {t('إغلاق', 'Close')}
              </button>
            </div>
          ) : (
            <form className="stack" onSubmit={submit}>
              <label className="field">
                <span className="label">{t('الاسم', 'Name')�����������������������������������������������������������������������������������������������������������������������������姁; 0m
              </label>
              <label className="field">
                <span className="label">{t('الوصف بالتفصيل', 'Detailed description')}</span>
                <textarea
                  className="textarea"
                  rows={5}
                  maxLength={2000}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={t('اشرح فكرتك، المتطلبات، والوقت المتوقع...', 'Explain your idea, requirements and expected timing...')}
                />
              </label>
              {error ? <p className="error-text">{error}</p> : null}
              <button type="submit" className="btn btn-primary" disabled={busy}>
                {busy ? t('جارٍ الإرسال...', 'Sending...') : t('إرسال', 'Send')}
              </button>
            </form>
          )}
        </Modal>
      ) : null}
    </div>
  );
}
