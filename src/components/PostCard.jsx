import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../lib/auth.jsx';
import { useI18n } from '../lib/i18n.jsx';
import { api, timeAgo } from '../lib/api.js';
import { errorText } from '../lib/errors.js';
import { PATHS } from '../routes.js';
import { Avatar, EmojiPicker, MediaGrid, Modal, Tag } from './ui.jsx';
import { Chat, Close, Send, Trash } from './icons.jsx';

export default function PostCard({ post, onChanged, onDeleted }) {
  const { user, staff } = useAuth();
  const { t, lang } = useI18n();
  const [picker, setPicker] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [comment, setComment] = useState('');
  const [reactors, setReactors] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const react = async (emoji) => {
    if (!user) {
      setError(t('سجّل الدخول للتفاعل مع المنشور', 'Sign in to react to posts'));
      return;
    }
    setPicker(false);
    setError('');
    setBusy(true);
    try {
      const res =
        post.myReaction === emoji
          ? await api(`/posts/${post.id}/react`, { method: 'DELETE' })
          : await api(`/posts/${post.id}/react`, { method: 'POST', body: { emoji } });
      onChanged?.(res.post);
    } catch (err) {
      setError(errorText(err.message, lang));
    } finally {
      setBusy(false);
    }
  };

  const submitComment = async (event) => {
    event.preventDefault();
    if (!comment.trim()) return;
    setBusy(true);
    setError('');
    try {
      const res = await api(`/posts/${post.id}/comments`, { method: 'POST', body: { body: comment.trim() } });
      setComment('');
      onChanged?.(res.post);
    } catch (err) {
      setError(errorText(err.message, lang));
    } finally {
      setBusy(false);
    }
  };

  const removeComment = async (commentId) => {
    try {
      await api(`/comments/${commentId}`, { method: 'DELETE' });
      const res = await api('/posts');
      const fresh = res.posts.find((p) => p.id === post.id);
      if (fresh) onChanged?.(fresh);
    } catch (err) {
      setError(errorText(err.message, lang));
    }
  };

  const removePost = async () => {
    if (!window.confirm(t('حذف هذا المنشور نهائياً؟', 'Delete this post permanently?'))) return;
    try {
      await api(`/posts/${post.id}`, { method: 'DELETE' });
      onDeleted?.(post.id);
    } catch (err) {
      setError(errorText(err.message, lang));
    }
  };

  const author = post.author || {};

  return (
    <article className="card post">
      <header className="post-head">
        <Link to={PATHS.profile(author.username)} className="row" style={{ gap: 10, minWidth: 0 }}>
          <Avatar user={author} size={42} />
          <span style={{ minWidth: 0 }}>
            <span className="row" style={{ gap: 7 }}>
              <strong style={{ fontSize: 14.5 }}>{author.name}</strong>
              <Tag user={author} />
            </span>
            <span className="small muted" style={{ display: 'block' }}>
              @{author.username} · {timeAgo(post.createdAt, lang)}
            </span>
          </span>
        </Link>
        {user?.role === 'dev' ? (
          <button type="button" className="icon-btn" onClick={removePost} aria-label={t('حذف', 'Delete')}>
            <Trash size={15} />
          </button>
        ) : null}
      </header>

      {post.body ? <p className="post-body">{post.body}</p> : null}
      <MediaGrid media={post.media} />

      {post.buttons?.length ? (
        <div className="row wrap" style={{ gap: 8, marginTop: 12 }}>
          {post.buttons.map((button, index) => (
            <a key={index} className="btn btn-soft btn-sm" href={button.url} target="_blank" rel="noreferrer noopener">
              {button.label}
            </a>
          ))}
        </div>
      ) : null}

      <div className="post-actions">
        <div className="row wrap" style={{ gap: 6 }}>
          {post.reactionSummary?.map((entry) => (
            <button
              key={entry.emoji}
              type="button"
              className={`reaction${post.myReaction === entry.emoji ? ' mine' : ''}`}
              onClick={() => react(entry.emoji)}
              title={t('تفاعل', 'React')}
            >
              <span>{entry.emoji}</span>
              <span className="count">{entry.count}</span>
            </button>
          ))}
          <button
            type="button"
            className="reaction"
            onClick={() => setReactors(post.reactions || [])}
            disabled={!post.reactions?.length}
            title={t('من تفاعل؟', 'Who reacted?')}
          >
            {t('المتفاعلون', 'Reactors')}
          </button>
        </div>

        <div className="row" style={{ gap: 6 }}>
          <div style={{ position: 'relative' }}>
            <button
              type="button"
              className="icon-btn"
              onClick={() => setPicker((v) => !v)}
              aria-label={t('تفاعل بإيموجي', 'React with emoji')}
            >
              <span style={{ fontSize: 16 }}>☺</span>
            </button>
            {picker ? <EmojiPicker onPick={react} onClose={() => setPicker(false)} /> : null}
          </div>
          <button type="button" className="icon-btn" onClick={() => setShowComments((v) => !v)} aria-label={t('التعليقات', 'Comments')}>
            <Chat size={16} />
          </button>
          <span className="small muted">{post.commentCount || 0}</span>
        </div>
      </div>

      {showComments ? (
        <div className="comments">
          {post.comments?.map((item) => (
            <div key={item.id} className="comment">
              <Link to={PATHS.profile(item.user?.username)}>
                <Avatar user={item.user} size={30} />
              </Link>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="row" style={{ gap: 6 }}>
                  <Link to={PATHS.profile(item.user?.username)} style={{ fontSize: 13, fontWeight: 600 }}>
                    {item.user?.name}
                  </Link>
                  <Tag user={item.user} />
                  <span className="small muted">{timeAgo(item.createdAt, lang)}</span>
                </div>
                <div className="comment-body">{item.body}</div>
              </div>
              {user && (user.id === item.user?.id || user.role === 'dev') ? (
                <button type="button" className="icon-btn" onClick={() => removeComment(item.id)} aria-label="delete">
                  <Close size={13} />
                </button>
              ) : null}
            </div>
          ))}

          {user ? (
            <form className="comment-form" onSubmit={submitComment}>
              <input
                className="input"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder={t('اكتب تعليقاً...', 'Write a comment...')}
                maxLength={500}
              />
              <button type="submit" className="icon-btn" disabled={busy} aria-label={t('إرسال', 'Send')}>
                <Send size={16} />
              </button>
            </form>
          ) : (
            <p className="small muted">
              <Link to={PATHS.login}>{t('سجّل الدخول', 'Sign in')}</Link> {t('للتعليق على المنشور.', 'to comment on posts.')}
            </p>
          )}
        </div>
      ) : null}

      {error ? <p className="error-text">{error}</p> : null}

      {reactors ? (
        <Modal title={t('من تفاعل مع المنشور', 'Who reacted')} onClose={() => setReactors(null)}>
          <div className="stack">
            {reactors.map((entry) => (
              <Link
                key={`${entry.user?.id}-${entry.emoji}`}
                to={PATHS.profile(entry.user?.username)}
                className="row-between reactor-row"
                onClick={() => setReactors(null)}
              >
                <span className="row" style={{ gap: 9 }}>
                  <Avatar user={entry.user} size={32} />
                  <span>
                    <strong style={{ fontSize: 13.5 }}>{entry.user?.name}</strong>
                    <span className="small muted" style={{ display: 'block' }}>
                      @{entry.user?.username}
                    </span>
                  </span>
                </span>
                <span style={{ fontSize: 18 }}>{entry.emoji}</span>
              </Link>
            ))}
          </div>
        </Modal>
      ) : null}
    </article>
  );
}
