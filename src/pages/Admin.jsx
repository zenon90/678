import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../lib/auth.jsx';
import { useI18n } from '../lib/i18n.jsx';
import { api, formatDate } from '../lib/api.js';
import { errorText } from '../lib/errors.js';
import { PATHS } from '../routes.js';
import { Avatar, Empty, Tag } from '../components/ui.jsx';
import { Check, Close, Send, Shield, Sparkles } from '../components/icons.jsx';

const TABS = [
  { key: 'users', ar: 'المستخدمون', en: 'Users' },
  { key: 'requests', ar: 'طلبات الخدمات', en: 'Service requests' },
  { key: 'badges', ar: 'طلبات الشارة', en: 'Badge requests' },
  { key: 'messages', ar: 'الرسائل', en: 'Messages' },
  { key: 'assistant', ar: 'المساعدة الذكية', en: 'Smart assistant' }
];

export default function Admin() {
  const { t, lang } = useI18n();
  const { user, staff } = useAuth();
  const [tab, setTab] = useState('users');
  const [users, setUsers] = useState([]);
  const [requests, setRequests] = useState([]);
  const [badges, setBadges] = useState([]);
  const [messages, setMessages] = useState([]);
  const [settings, setSettings] = useState({ knowledge: '', hasGeminiKey: false, geminiKeySource: 'none' });
  const [geminiKey, setGeminiKey] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);

  const isDev = user?.role === 'dev';

  const load = useCallback(async () => {
    if (!isDev) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [u, r, b, m, s] = await Promise.all([
        api('/admin/users'),
        api('/requests'),
        api('/admin/badges'),
        api('/admin/messages'),
        api('/admin/settings')
      ]);
      setUsers(u.users);
      setRequests(r.requests);
      setBadges(b.requests);
      setMessages(m.messages);
      setSettings(s);
    } catch (err) {
      setError(errorText(err.message, lang));
    } finally {
      setLoading(false);
    }
  }, [isDev, lang]);

  useEffect(() => {
    load();
  }, [load]);

  const act = async (fn) => {
    setError('');
    setNotice('');
    try {
      await fn();
      await load();
    } catch (err) {
      setError(errorText(err.message, lang));
    }
  };

  const saveSettings = async (event) => {
    event.preventDefault();
    await act(async () => {
      const body = { knowledge: settings.knowledge };
      if (geminiKey.trim()) body.geminiKey = geminiKey.trim();
      await api('/admin/settings', { method: 'PUT', body });
      setGeminiKey('');
      setNotice(t('تم حفظ إعدادات المساعدة.', 'Assistant settings saved.'));
    });
  };

  if (!staff) {
    return (
      <div className="container narrow">
        <Empty text={t('هذه الصفحة للمطور فقط.', 'This page is for the developer only.')} />
        <Link to={PATHS.home} className="btn btn-ghost">{t('العودة للرئيسية', 'Back home')}</Link>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="section-head">
        <h2>{t('لوحة التحكم', 'Control panel')}</h2>
        <span className="small muted">{users.length} {t('حساب', 'accounts')}</span>
      </div>

      <div className="tabs">
        {TABS.map((item) => (
          <button key={item.key} type="button" className={`tab ${tab === item.key ? 'active' : ''}`} onClick={() => setTab(item.key)}>
            {t(item.ar, item.en)}
          </button>
        ))}
      </div>

      {error ? <p className="error-text">{error}</p> : null}
      {notice ? <p className="ok-text">{notice}</p> : null}
      {loading ? <p className="muted">{t('جارٍ التحميل...', 'Loading...')}</p> : null}

      {tab === 'users' ? (
        <div className="card table-card">
          <div className="table">
            <div className="table-row table-head">
              <span>{t('اسم المستخدم', 'Username')}</span>
              <span>{t('التحكم في الحساب', 'Account control')}</span>
            </div>
            {users.map((account) => (
              <div key={account.id} className="table-row">
                <span className="row" style={{ gap: 10, alignItems: 'center' }}>
                  <Avatar user={account} size={30} />
                  <span>
                    {account.username}
                    {account.banned ? <span className="pill danger" style={{ marginInlineStart: 8 }}>{t('محظور', 'Banned')}</span> : null}
                    {account.role === 'admin' ? <span className="pill" style={{ marginInlineStart: 8 }}>{t('مشرف', 'Moderator')}</span> : null}
                  </span>
                </span>
                <span className="row wrap" style={{ gap: 8 }}>
                  <Link to={PATHS.profile(account.username)} className="btn btn-soft btn-xs">
                    {t('فتح الملف', 'Open profile')}
                  </Link>
                  <Link to={PATHS.profile(account.username)} className="btn btn-ghost btn-xs">
                    <Shield size={12} /> {t('تحكم', 'Manage')}
                  </Link>
                </span>
              </div>
            ))}
            {!users.length ? <Empty text={t('لا يوجد مستخدمون.', 'No users.')} /> : null}
          </div>
        </div>
      ) : null}

      {tab === 'requests' ? (
        <div className="stack-lg">
          {requests.map((request) => (
            <article key={request.id} className="card">
              <div className="row wrap" style={{ justifyContent: 'space-between', gap: 8 }}>
                <h3 style={{ margin: 0 }}>{request.name}</h3>
                <span className="pill">{request.service}</span>
              </div>
              <p className="muted small" style={{ whiteSpace: 'pre-wrap' }}>{request.description}</p>
              <div className="row wrap" style={{ gap: 8 }}>
                <span className="small muted">{formatDate(request.createdAt, lang)}</span>
                {['new', 'in_progress', 'done'].map((status) => (
                  <button
                    key={status}
                    type="button"
                    className={`btn btn-xs ${request.status === status ? 'btn-primary' : 'btn-ghost'}`}
                    onClick={() => act(() => api(`/requests/${request.id}`, { method: 'PATCH', body: { status } }))}
                  >
                    {status === 'new' ? t('جديد', 'New') : status === 'in_progress' ? t('قيد التنفيذ', 'In progress') : t('منجز', 'Done')}
                  </button>
                ))}
              </div>
            </article>
          ))}
          {!requests.length ? <Empty text={t('لا توجد طلبات.', 'No requests.')} /> : null}
        </div>
      ) : null}

      {tab === 'badges' ? (
        <div className="stack-lg">
          {badges.map((account) => (
            <article key={account.id} className="card row wrap" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="row" style={{ gap: 10, alignItems: 'center' }}>
                <Avatar user={account} size={34} />
                <span>
                  {account.name} <span className="muted small">@{account.username}</span>
                </span>
              </span>
              <span className="row" style={{ gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-primary btn-xs"
                  onClick={() => act(() => api(`/admin/badges/${account.id}`, { method: 'POST', body: { action: 'approve' } }))}
                >
                  <Check size={13} /> {t('قبول', 'Approve')}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-xs"
                  onClick={() => act(() => api(`/admin/badges/${account.id}`, { method: 'POST', body: { action: 'reject' } }))}
                >
                  <Close size={13} /> {t('رفض', 'Reject')}
                </button>
              </span>
            </article>
          ))}
          {!badges.length ? <Empty text={t('لا توجد طلبات شارة.', 'No badge requests.')} /> : null}
        </div>
      ) : null}

      {tab === 'messages' ? (
        <div className="stack-lg">
          {messages.map((message) => (
            <article key={message.id} className="card">
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <strong>{message.fromName || t('زائر', 'Visitor')}</strong>
                <span className="small muted">{formatDate(message.createdAt, lang)}</span>
              </div>
              <p style={{ margin: '8px 0 0', whiteSpace: 'pre-wrap' }}>{message.body}</p>
            </article>
          ))}
          {!messages.length ? <Empty text={t('لا توجد رسائل.', 'No messages.')} /> : null}
        </div>
      ) : null}

      {tab === 'assistant' ? (
        <form className="card stack" onSubmit={saveSettings}>
          <h3 style={{ margin: 0 }}>
            <Sparkles size={16} /> {t('تعليم المساعدة الذكية', 'Teach the smart assistant')}
          </h3>
          <p className="small muted" style={{ margin: 0 }}>
            {t(
              'اكتب هنا كل ما تريد أن تعرفه المساعدة عنك وعن أعمالك وخدماتك.',
              'Write everything the assistant should know about you, your work and services.'
            )}
          </p>
          <textarea
            className="textarea"
            rows={10}
            maxLength={12000}
            value={settings.knowledge}
            onChange={(e) => setSettings({ ...settings, knowledge: e.target.value })}
          />
          <label className="field">
            <span className="label">{t('مفتاح Gemini', 'Gemini API key')}</span>
            <input
              className="input"
              type="password"
              value={geminiKey}
              placeholder={settings.hasGeminiKey ? t('مفتاح محفوظ — اكتب مفتاحاً جديداً للاستبدال', 'Key saved — type a new one to replace') : 'AIza...'}
              onChange={(e) => setGeminiKey(e.target.value)}
            />
            <span className="small muted">
              {settings.geminiKeySource === 'env'
                ? t('المفتاح يُقرأ من متغيرات البيئة.', 'The key is read from environment variables.')
                : settings.hasGeminiKey
                  ? t('المفتاح محفوظ في إعدادات الموقع.', 'The key is stored in site settings.')
                  : t('لا يوجد مفتاح بعد.', 'No key yet.')}
            </span>
          </label>
          <button type="submit" className="btn btn-primary">
            <Send size={15} /> {t('حفظ', 'Save')}
          </button>
        </form>
      ) : null}
    </div>
  );
}
