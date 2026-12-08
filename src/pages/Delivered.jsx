import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../lib/auth.jsx';
import { useI18n } from '../lib/i18n.jsx';
import { api } from '../lib/api.js';
import { errorText } from '../lib/errors.js';
import { Empty, ImageFallback, Modal } from '../components/ui.jsx';
import { Uploader } from '../components/Uploader.jsx';
import { Download, Globe, Plus, Trash, User } from '../components/icons.jsx';

const CATEGORIES = [
  { key: 'apps', ar: 'تطبيقات', en: 'Apps' },
  { key: 'websites', ar: 'مواقع إلكترونية', en: 'Websites' },
  { key: 'bots', ar: 'بوتات', en: 'Bots' }
];

export default function Delivered() {
  const { t, lang } = useI18n();
  const { user } = useAuth();
  const isDev = user?.role === 'dev';
  const [tab, setTab] = useState('apps');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await api('/delivered');
      setItems(res.items);
    } catch (err) {
      setError(errorText(err.message, lang));
    } finally {
      setLoading(false);
    }
  }, [lang]);

  useEffect(() => {
    load();
  }, [load]);

  const openForm = () => {
    setError('');
    setForm({
      category: tab,
      title: '',
      description: '',
      image: '',
      link: '',
      apk: '',
      client: { name: '', url: '' }
    });
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!form.title.trim()) {
      setError(errorText('missing_title', lang));
      return;
    }
    setBusy(true);
    try {
      const res = await api('/delivered', { method: 'POST', body: form });
      setItems((prev) => [res.item, ...prev]);
      setForm(null);
    } catch (err) {
      setError(errorText(err.message, lang));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (itemId) => {
    if (!window.confirm(t('حذف هذه الخدمة؟', 'Delete this service?'))) return;
    try {
      await api(`/delivered/${itemId}`, { method: 'DELETE' });
      setItems((prev) => prev.filter((item) => item.id !== itemId));
    } catch (err) {
      setError(errorText(err.message, lang));
    }
  };

  const visible = items.filter((item) => item.category === tab);

  return (
    <div className="container">
      <div className="section-head">
        <h2>{t('خدمات تم تقديمها', 'Delivered services')}</h2>
        <span className="small muted">{t('أعمال سُلّمت لعملاء فعليين', 'Projects delivered to real clients')}</span>
      </div>

      <div className="tabs">
        {CATEGORIES.map((category) => (
          <button
            key={category.key}
            type="button"
            className={`tab ${tab === category.key ? 'active' : ''}`}
            onClick={() => setTab(category.key)}
          >
            {t(category.ar, category.en)}
          </button>
        ))}
      </div>

      {error ? <p className="error-text">{error}</p> : null}
      {loading ? <p className="muted">{t('جارٍ التحميل...', 'Loading...')}</p> : null}

      <div className="grid works-grid">
        {visible.map((item) => (
          <article key={item.id} className="card work-card">
            <ImageFallback url={item.image} alt={item.title} className="work-image" />
            <div className="work-body">
              <h3>{item.title}</h3>
              {item.description ? <p className="muted small">{item.description}</p> : null}
              <div className="row wrap" style={{ gap: 8, marginTop: 12 }}>
                {item.link ? (
                  <a className="btn btn-ghost btn-xs" href={item.link} target="_blank" rel="noreferrer noopener">
                    <Globe size={13} /> {t('زيارة', 'Visit')}
                  </a>
                ) : null}
                {item.apk ? (
                  <a className="btn btn-ghost btn-xs" href={item.apk} target="_blank" rel="noreferrer noopener">
                    <Download size={13} /> APK
                  </a>
                ) : null}
                {item.client?.name ? (
                  item.client.url ? (
                    <a className="btn btn-soft btn-xs" href={item.client.url} target="_blank" rel="noreferrer noopener">
                      <User size={13} /> {item.client.name}
                    </a>
                  ) : (
                    <span className="btn btn-soft btn-xs">
                      <User size={13} /> {item.client.name}
                    </span>
                  )
                ) : null}
                {isDev ? (
                  <button type="button" className="icon-btn" onClick={() => remove(item.id)} aria-label="delete">
                    <Trash size={14} />
                  </button>
                ) : null}
              </div>
            </div>
          </article>
        ))}

        {isDev ? (
          <button type="button" className="card add-card" onClick={openForm}>
            <span className="add-plus">
              <Plus size={20} />
            </span>
            <span>{t('إضافة خدمة تم تقديمها', 'Add delivered service')}</span>
          </button>
        ) : null}
      </div>

      {!loading && !visible.length && !isDev ? (
        <Empty text={t('لا توجد خدمات في هذا التصنيف بعد.', 'No delivered services in this category yet.')} />
      ) : null}

      {form ? (
        <Modal title={t('إضافة خدمة تم تقديمها', 'Add delivered service')} onClose={() => setForm(null)} wide>
          <form className="stack" onSubmit={submit}>
            <label className="field">
              <span className="label">{t('التصنيف', 'Category')}</span>
              <select className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {CATEGORIES.map((category) => (
                  <option key={category.key} value={category.key}>
                    {t(category.ar, category.en)}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span className="label">{t('الاسم', 'Name')}</span>
              <input className="input" maxLength={80} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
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
              <span className="label">{t('صورة', 'Image')}</span>
              <Uploader value={form.image} onChange={(url) => setForm({ ...form, image: url })} accept="image/*" />
            </div>
            <label className="field">
              <span className="label">{t('الرابط', 'Link')}</span>
              <input className="input" placeholder="https://" value={form.link} onChange={(e) => setForm({ ...form, link: e.target.value })} />
            </label>
            {form.category === 'apps' ? (
              <div className="field">
                <span className="label">{t('ملف APK', 'APK file')}</span>
                <Uploader
                  value={form.apk}
                  onChange={(url) => setForm({ ...form, apk: url })}
                  accept=".apk,application/vnd.android.package-archive"
                  label={t('رفع ملف APK', 'Upload APK')}
                />
              </div>
            ) : null}
            <div className="field">
              <span className="label">{t('صاحب الطلب', 'Client')}</span>
              <div className="row wrap" style={{ gap: 8 }}>
                <input
                  className="input"
                  style={{ flex: '1 1 140px' }}
                  placeholder={t('اسم العميل', 'Client name')}
                  value={form.client.name}
                  maxLength={40}
                  onChange={(e) => setForm({ ...form, client: { ...form.client, name: e.target.value } })}
                />
                <input
                  className="input"
                  style={{ flex: '2 1 200px' }}
                  placeholder={t('رابط العميل', 'Client link')}
                  value={form.client.url}
                  onChange={(e) => setForm({ ...form, client: { ...form.client, url: e.target.value } })}
                />
              </div>
            </div>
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
