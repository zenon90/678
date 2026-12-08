import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../lib/auth.jsx';
import { useI18n } from '../lib/i18n.jsx';
import { api, formatDate } from '../lib/api.js';
import { errorText } from '../lib/errors.js';
import { PATHS } from '../routes.js';
import { Avatar, Empty, Modal, Tag } from '../components/ui.jsx';
import { Uploader } from '../components/Uploader.jsx';
import { Check, Chat, Send, Shield, Sparkles, Trash, User } from '../components/icons.jsx';

export default function Profile() {
  const { username } = useParams();
  const { t, lang } = useI18n();
  const { user: me, refresh } = useAuth();
  const [profile, setProfile] = useState(null);
  const [stats, setStats] = useState({ posts: 0, comments: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: '', username: '', bio: '', tag: '', avatar: '' });
  const [messageOpen, setMessageOpen] = useState(false);
  const [messageBody, setMessageBody] = useState('');
  const [messages, setMessages] = useState([]);

  const isSelf = me && profile && me.id === profile.id;
  const isDev = me?.role === 'dev';

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api(`/users/${encodeURIComponent(username)}`);
      setProfile(res.user);
      setStats(res.stats);
      setForm({
        name: res.user.name || '',
        username: res.user.username || '',
        bio: res.user.bio || '',
        tag: res.user.tag || '',
        avatar: res.user.avatar || ''
      });
    } catch (err) {
      setError(errorText(err.message, lang));
    } finally {
      setLoading(false);
    }
  }, [username, lang]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!me) return;
    api('/users/me/messages')
      .then((res) => setMessages(res.messages))
      .catch(() => setMessages([]));
  }, [me]);

  const save = async (event) => {
    event.preventDefault();
    setError('');
    setNotice('');
    try {
      const res = await api('/users/me', { method: 'PATCH', body: form });
      setProfile(res.user);
      setEditing(false);
      setNotice(t('تم حفظ الملف الشخصي.', 'Profile saved.'));
      await refresh();
    } catch (err) {
      setError(errorText(err.message, lang));
    }
  };

  const requestBadge = async () => {
    try {
      await api('/users/me/dev-badge', { method: 'POST' });
      setNotice(t('تم إرسال طلب شارة المبرمج إلى المطور.', 'Your developer badge request was sent.'));
      await load();
    } catch (err) {
      setError(errorText(err.message, lang));
    }
  };

  const adminAction = async (path, body, confirmText) => {
    if (confirmText && !window.confirm(confirmText)) return;
    try {
      await api(path, { method: body ? 'POST' : 'DELETE', body });
      setNotice(t('تم تنفيذ الإجراء.', 'Action completed.'));
      await load();
    } catch (err) {
      setError(errorText(err.message, lang));
    }
  };

  const sendMessage = async (event) => {
    event.preventDefault();
    try {
      await api(`/admin/users/${profile.id}/message`, { method: 'POST', body: { body: messageBody } });
      setMessageBody('');
      setMessageOpen(false);
      setNotice(t('تم إرسال الرسالة.', 'Message sent.'));
    } catch (err) {
      setError(errorText(err.message, lang));
    }
  };

  if (loading) return <div className="container narrow"><p className="muted">{t('جارٍ التحميل...', 'Loading...')}</p></div>;
  if (!profile) {
    return (
      <div className="container narrow">
        <Empty text={t('لم يتم العثور على هذا المستخدم.', 'This user was not found.')} />
        <Link to={PATHS.home} className="btn btn-ghost">{t('العودة للرئيسية', 'Back home')}</Link>
      </div>
    );
  }

  return (
    <div className="container narrow">
      <section className="card profile-head">
        <div className="profile-avatar">
          <Avatar user={profile} size={92} />
        </div>
        <div style={{ flex: 1, minWidth: 200 }}>
          <div className="row wrap" style={{ gap: 8, alignItems: 'center' }}>
            <h2 style={{ margin: 0 }}>{profile.name}</h2>
            <Tag user={profile} />
            {profile.role === 'dev' ? <span className="pill">Developer</span> : null}
            {profile.devBadge === 'approved' ? <span className="pill">API</span> : null}
            {profile.banned ? <span className="pill danger">{t('محظور', 'Banned')}</span> : null}
          </div>
          <p className="muted" style={{ margin: '4px 0 0' }}>@{profile.username}</p>
          {profile.bio ? <p style={{ margin: '10px 0 0' }}>{profile.bio}</p> : null}
          <p className="small muted" style={{ margin: '10px 0 0' }}>
            {t('عضو منذ', 'Member since')} {formatDate(profile.createdAt, lang)} · {stats.posts} {t('منشور', 'posts')} ·{' '}
            {stats.comments} {t('تعليق', 'comments')}
          </p>
        </div>
      </section>

      {error ? <p className="error-text">{error}</p> : null}
      {notice ? <p className="ok-text">{notice}</p> : null}

      {isSelf ? (
        <section className="card" style={{ marginTop: 16 }}>
          <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ margin: 0 }}>{t('ملفي الشخصي', 'My profile')}</h3>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing((v) => !v)}>
              {editing ? t('إلغاء', 'Cancel') : t('تعديل', 'Edit')}
            </button>
          </div>

          {editing ? (
            <form className="stack" style={{ marginTop: 14 }} onSubmit={save}>
              <div className="field">
                <span className="label">{t('صورة الملف الشخصي', 'Profile picture')}</span>
                <div className="row" style={{ gap: 12, alignItems: 'center' }}>
                  <Avatar user={{ ...profile, avatar: form.avatar }} size={56} />
                  <Uploader value={form.avatar} onChange={(url) => setForm({ ...form, avatar: url })} accept="image/*" label={t('تغيير الصورة', 'Change picture')} />
                </div>
              </div>
              <label className="field">
                <span className="label">{t('الاسم (حتى 35 حرفاً، بدون إيموجي)', 'Name (up to 35 characters, no emojis)')}</span>
                <input className="input" maxLength={35} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </label>
              <label className="field">
                <span className="label">{t('اسم المستخدم (حتى 15 حرفاً إنجليزياً أو _)', 'Username (up to 15 English letters or _)')}</span>
                <input className="input" maxLength={15} value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
              </label>
              <label className="field">
                <span className="label">{t('الوصف (حتى 75 حرفاً)', 'Bio (up to 75 characters)')}</span>
                <textarea className="textarea" rows={2} maxLength={75} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
              </label>
              {me?.role === 'dev' ? (
                <label className="field">
                  <span className="label">{t('وسمي في قناة التحديثات', 'My tag in the updates channel')}</span>
                  <input className="input" maxLength={20} value={form.tag} onChange={(e) => setForm({ ...form, tag: e.target.value })} />
                </label>
              ) : null}
              <button type="submit" className="btn btn-primary">{t('حفظ التغييرات', 'Save changes')}</button>
            </form>
          ) : (
            <div className="row wrap" style={{ gap: 10, marginTop: 12 }}>
              {profile.devBadge !== 'approved' && me?.role !== 'dev' ? (
                <button type="button" className="btn btn-soft btn-sm" onClick={requestBadge} disabled={profile.devBadge === 'pending'}>
                  <Sparkles size={14} />{' '}
                  {profile.devBadge === 'pending' ? t('الطلب قيد المراجعة', 'Request pending') : t('طلب الحصول على شارة مبرمج', 'Request developer badge')}
                </button>
              ) : null}
              {profile.devBadge === 'approved' || me?.role === 'dev' ? (
                <Link to={PATHS.api} className="btn btn-soft btn-sm">
                  <User size={14} /> {t('منصة API', 'API platform')}
                </Link>
              ) : null}
            </div>
          )}

          {messages.length ? (
            <div style={{ marginTop: 18 }}>
              <h4 style={{ marginBottom: 8 }}>{t('رسائل المطور', 'Messages from the developer')}</h4>
              <div className="stack">
                {messages.map((msg) => (
                  <div key={msg.id} className="msg-card">
                    <p style={{ margin: 0 }}>{msg.body}</p>
                    <span className="small muted">{formatDate(msg.createdAt, lang)}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </section>
      ) : null}

      {isDev && !isSelf ? (
        <section className="card" style={{ marginTop: 16 }}>
          <h3 style={{ marginTop: 0 }}>{t('التحكم في الحساب', 'Account control')}</h3>
          <div className="row wrap" style={{ gap: 10 }}>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() =>
                adminAction(
                  `/admin/users/${profile.id}/ban`,
                  { banned: !profile.banned },
                  profile.banned ? t('إلغاء الحظر؟', 'Unban this user?') : t('حظر هذا المستخدم؟', 'Ban this user?')
                )
              }
            >
              <Shield size={14} /> {profile.banned ? t('إلغاء الحظر', 'Unban') : t('حظر المستخدم', 'Ban user')}
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() =>
                adminAction(
                  `/admin/users/${profile.id}/role`,
                  { role: profile.role === 'admin' ? 'user' : 'admin' },
                  profile.role === 'admin' ? t('عزل المشرف؟', 'Remove moderator role?') : t('ترقية إلى مشرف؟', 'Promote to moderator?')
                )
              }
            >
              <Check size={14} /> {profile.role === 'admin' ? t('عزل', 'Demote') : t('ترقية إلى مشرف', 'Promote')}
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setMessageOpen(true)}>
              <Chat size={14} /> {t('مراسلة', 'Message')}
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm danger"
              onClick={() => adminAction(`/admin/users/${profile.id}`, null, t('حذف هذا الحساب نهائياً؟', 'Delete this account permanently?'))}
            >
              <Trash size={14} /> {t('حذف الحساب', 'Delete account')}
            </button>
          </div>
        </section>
      ) : null}

      {messageOpen ? (
        <Modal title={t('مراسلة المستخدم', 'Message user')} onClose={() => setMessageOpen(false)}>
          <form className="stack" onSubmit={sendMessage}>
            <textarea
              className="textarea"
              rows={4}
              maxLength={1000}
              value={messageBody}
              onChange={(e) => setMessageBody(e.target.value)}
              placeholder={t('اكتب رسالتك...', 'Write your message...')}
            />
            <button type="submit" className="btn btn-primary" disabled={!messageBody.trim()}>
              <Send size={15} /> {t('إرسال', 'Send')}
            </button>
          </form>
        </Modal>
      ) : null}
    </div>
  );
}
