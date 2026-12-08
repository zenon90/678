import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../lib/auth.jsx';
import { useI18n } from '../lib/i18n.jsx';
import { api } from '../lib/api.js';
import { errorText } from '../lib/errors.js';
import { Empty, ImageFallback, Modal } from '../components/ui.jsx';
import { Uploader } from '../components/Uploader.jsx';
import { Close, Download, Globe, Plus, Trash } from '../components/icons.jsx';

const DEV_CATEGORIES = [
  { key: 'websites', ar: 'مواقع إلكترونية', en: 'Websites' },
  { key: 'apps', ar: 'تطبيقات', en: 'Apps' },
  { key: 'whatsapp', ar: 'بوتات واتساب', en: 'WhatsApp bots' },
  { key: 'telegram', ar: 'بوتات تليجرام', en: 'Telegram bots' },
  { key: 'discord', ar: 'بوتات ديسكورد', en: 'Discord bots' }
];

function emptyForm(kind, category) {
  return {
    kind,
    category: category || 'websites',
    title: '',
    description: '',
    image: '',
    link: '',
    apk: '',
    collaborators: []
  };
}

export default function Works({ kind }) {
  const { t, lang } = useI18n();
  const { user } = useAuth();
  const isDev = user?.role === 'dev';
  const [works, setWorks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await api(`/works?kind=${kind}`);
      setWorks(res.works);
    } catch (err) {
      setError(errorText(err.message, lang));
    } finally {
      setLoading(false);
    }
  }, [kind, lang]);

  useEffect(() => {
    setLoading(true);
    load();
  }, [load]);

  const openForm = (category) => {
    setError('');
    setForm(emptyForm(kind, category));
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!form.title.trim()) {
      setError(errorText('missing_title', lang));
      return;
    }
    setBusy(true);
    try {
      const res = await api('/works', { method: 'POST', body: form });
      setWorks((prev) => [res.work, ...prev]);
      setForm(null);
    } catch (err) {
      setError(errorText(err.message, lang));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (workId) => {
    if (!window.confirm(t('حذف هذا المشروع؟', 'Delete this project?'))) return;
    try {
      await api(`/works/${workId}`, { method: 'DELETE' });
      setWorks((prev) => prev.filter((w) => w.id !== workId));
    } catch (err) {
      setError(errorText(err.message, lang));
    }
  };

  const card = (work) => (
    <article key={work.id} className="card work-card">
      <ImageFallback url={work.image} alt={work.title} className="work-image" />
      <div className="work-body">
        <h3>{work.title}</h3>
        {work.description ? <p className="muted small">{work.description}</p> : null}
        {work.collaborators?.length ? (
          <div className="row wrap" style={{ gap: 6, marginTop: 8 }}>
            {work.collaborators.map((collab) => (
              <a key={collab.url} className="btn btn-soft btn-xs" href={collab.url} target="_blank" rel="noreferrer noopener">
                {collab.name}
              </a>
            ))}
          </div>
        ) : null}
        <div className="row wrap" style={{ gap: 8, marginTop: 12 }}>
          {work.link ? (
            <a className="btn btn-ghost btn-xs" href={work.link} target="_blank" rel="noreferrer noopener">
              <Globe size={13} /> {t('زيارة', 'Visit')}
            </a>
          ) : null}
          {work.apk ? (
            <a className="btn btn-ghost btn-xs" href={work.apk} target="_blank" rel="noreferrer noopener">
              <Download size={13} /> APK
            </a>
          ) : null}
          {isDev ? (
            <button type="button" className="icon-btn" onClick={() => remove(work.id)} aria-label="delete">
              <Trash size={14} />
            </button>
          ) : null}
        </div>
      </div>
    </article>
  );

  const sections =
    kind === 'collab'
      ? [{ key: 'collab', ar: 'أعمال التعاون', en: 'Collaborations' }]
      : DEV_CATEGORIES;

  return (
    <div className="container">
      <div className="section-head">
        <h2>{kind === 'collab' ? t('أعمال التعاون', 'Collaborations') : t('أعمال المطور', 'Developer works')}</h2>
        <span className="small muted">
          {kind === 'collab'
            ? t('مشاريع صنعتها مع مطورين آخرين', 'Projects built with other developers')
            : t('كل ما صنعته من مواقع وتطبيقات وبوتات', 'Everything I built: websites, apps and bots')}
        </span>
      </div>

      {error ? <p className="error-text">{error}</p> : null}
      {loading ? <p className="muted">{t('جارٍ التحميل...', 'Loading...')}</p> : null}

      {sections.map((section) => {
        const list = works.filter((work) => (kind === 'collab' ? true : work.category === section.key));
        return (
          <section key={section.key} style={{ marginBottom: 26 }}>
            <div className="section-head small-head">
              <h3>{t(section.ar, section.en)}</h3>
              <span className="small muted">{list.length}</span>
            </div>
            <div className="grid works-grid">
              {list.map(card)}
              {isDev ? (
                <button type="button" className="card add-card" onClick={() => openForm(kind === 'collab' ? 'apps' : section.key)}>
                  <span className="add-plus">
                    <Plus size={20} />
                  </span>
                  <span>{t('إضافة مشروع', 'Add project')}</span>
                </button>
              ) : null}
            </div>
            {!list.length && !isDev ? <Empty text={t('لا توجد أعمال في هذا القسم بعد.', 'No works in this section yet.')} /> : null}
          </section>
        );
      })}

      {form ? (
        <Modal
          title={kind === 'collab' ? t('إضافة عمل تعاون', 'Add collaboration') : t('إضافة مشروع', 'Add project')}
          onClose={() => setForm(null)}
          wide
        >
          <form className="stack" onSubmit={submit}>
            {kind === 'dev' ? (
              <label className="field">
                <span className="label">{t('القسم', 'Section')}</span>
                <select className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                  {DEV_CATEGORIES.map((cat) => (
                    <option key={cat.key} value={cat.key}>
                      {t(cat.ar, cat.en)}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}

            <label className="field">
              <span className="label">{t('الاسم', 'Name')}</span>
              <input className="input" value={form.title} maxLength={80} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </label>

            <label className="field">
              <span className="label">{t('الوصف', 'Description')}</span>
              <textarea
                className="textarea"
                rows={3}
                maxLength={1200}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </label>

            <div className="field">
              <span className="label">{t('صورة المشروع', 'Project image')}</span>
              <Uploader value={form.image} onChange={(url) => setForm({ ...form, image: url })} accept="image/*" />
            </div>

            <label className="field">
              <span className="label">{t('الرابط', 'Link')}</span>
              <input className="input" value={form.link} placeholder="https://" onChange={(e) => setForm({ ...form, link: e.target.value })} />
            </label>

            {form.category === 'apps' || kind === 'collab' ? (
              <div className="field">
                <span className="label">{t('ملف APK (إن كان تطبيقاً)', 'APK file (if it is an app)')}</span>
                <Uploader
                  value={form.apk}
                  onChange={(url) => setForm({ ...form, apk: url })}
                  accept=".apk,application/vnd.android.package-archive"
                  label={t('رفع ملف APK', 'Upload APK')}
                />
              </div>
            ) : null}

            {kind === 'collab' ? (
              <div className="field">
                <span className="label">{t('المتعاونون (حتى 10)', 'Collaborators (up to 10)')}</span>
                <div className="stack">
                  {form.collaborators.map((collab, index) => (
                    <div key={index} className="row wrap" style={{ gap: 8 }}>
                      <input
                        className="input"
                        style={{ flex: '1 1 120px' }}
                        placeholder={t('الاسم', 'Name')}
                        value={collab.name}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            collaborators: form.collaborators.map((c, i) => (i === index ? { ...c, name: e.target.value } : c))
                          })
                        }
                      />
                      <input
                        className="input"
                        style={{ flex: '2 1 200px' }}
                        placeholder="https://"
                        value={collab.url}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            collaborators: form.collaborators.map((c, i) => (i === index ? { ...c, url: e.target.value } : c))
                          })
                        }
                      />
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => setForm({ ...form, collaborators: form.collaborators.filter((_, i) => i !== index) })}
                      >
                        <Close size={14} />
                      </button>
                    </div>
                  ))}
                  {form.collaborators.length < 10 ? (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => setForm({ ...form, collaborators: [...form.collaborators, { name: '', url: '' }] })}
                    >
                      <Plus size={14} /> {t('إضافة متعاون', 'Add collaborator')}
                    </button>
                  ) : null}
                </div>
              </div>
            ) : null}

            {error ? <p className="error-text">{error}</p> : null}
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? t('جارٍ الحفظ...', 'Saving...') : t('حفظ', 'Save')}
            </button>
          </form>
        </Modal>
      ) : null}
    </div>
  );
}
