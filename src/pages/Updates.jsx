import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../lib/auth.jsx';
import { useI18n } from '../lib/i18n.jsx';
import { api } from '../lib/api.js';
import { errorText } from '../lib/errors.js';
import { PATHS } from '../routes.js';
import PostCard from '../components/PostCard.jsx';
import { Uploader, readVideoDuration } from '../components/Uploader.jsx';
import { Empty } from '../components/ui.jsx';
import { Close, Image as ImageIcon, Link2 as LinkIcon, Paperclip, Plus, Send } from '../components/icons.jsx';

const MAX_VIDEO_SECONDS = 300;

export default function Updates() {
  const { t, lang } = useI18n();
  const { user, staff } = useAuth();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [body, setBody] = useState('');
  const [media, setMedia] = useState([]);
  const [buttons, setButtons] = useState([]);
  const [attachOpen, setAttachOpen] = useState(false);
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef(null);

  const load = useCallback(async () => {
    try {
      const res = await api('/posts');
      setPosts(res.posts);
    } catch (err) {
      setError(errorText(err.message, lang));
    } finally {
      setLoading(false);
    }
  }, [lang]);

  useEffect(() => {
    load();
  }, [load]);

  const addMedia = async (url) => {
    if (url) setMedia((prev) => [...prev, url].slice(0, 4));
  };

  const checkVideo = async (file) => {
    if (!file.type.startsWith('video/')) return '';
    const duration = await readVideoDuration(file);
    if (duration > MAX_VIDEO_SECONDS) {
      return t('مدة الفيديو يجب ألا تتجاوز 5 دقائق', 'Video must be 5 minutes or shorter');
    }
    return '';
  };

  const publish = async (event) => {
    event.preventDefault();
    setError('');
    if (!body.trim() && !media.length && !buttons.length) {
      setError(errorText('empty_post', lang));
      return;
    }
    setPosting(true);
    try {
      const cleanButtons = buttons.filter((b) => b.label.trim() && b.url.trim()).slice(0, 3);
      const res = await api('/posts', {
        method: 'POST',
        body: { body: body.trim(), media, buttons: cleanButtons }
      });
      setPosts((prev) => [res.post, ...prev]);
      setBody('');
      setMedia([]);
      setButtons([]);
    } catch (err) {
      setError(errorText(err.message, lang));
    } finally {
      setPosting(false);
    }
  };

  const replacePost = (post) => setPosts((prev) => prev.map((p) => (p.id === post.id ? post : p)));
  const removePost = (postId) => setPosts((prev) => prev.filter((p) => p.id !== postId));

  return (
    <div className="container narrow">
      <div className="section-head">
        <h2>{t('قناة التحديثات', 'Updates channel')}</h2>
        <span className="small muted">{t('انشر، تفاعل، وعلّق', 'Publish, react and comment')}</span>
      </div>

      {staff ? (
        <form className="card composer" onSubmit={publish}>
          <textarea
            className="textarea"
            rows={3}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder={t('اكتب تحديثاً جديداً...', 'Write a new update...')}
            maxLength={2000}
          />

          {media.length ? (
            <div className="row wrap" style={{ gap: 8, marginTop: 10 }}>
              {media.map((url) => (
                <div key={url} className="chip-media">
                  {/\.(mp4|webm|mov)$/i.test(url) ? (
                    <video src={url} muted />
                  ) : (
                    <img src={url} alt="" />
                  )}
                  <button type="button" className="icon-btn" onClick={() => setMedia((p) => p.filter((m) => m !== url))}>
                    <Close size={12} />
                  </button>
                </div>
              ))}
            </div>
          ) : null}

          {buttons.map((button, index) => (
            <div key={index} className="row wrap" style={{ gap: 8, marginTop: 10 }}>
              <input
                className="input"
                style={{ flex: '1 1 140px' }}
                placeholder={t('اسم الزر', 'Button label')}
                value={button.label}
                maxLength={40}
                onChange={(e) =>
                  setButtons((prev) => prev.map((b, i) => (i === index ? { ...b, label: e.target.value } : b)))
                }
              />
              <input
                className="input"
                style={{ flex: '2 1 220px' }}
                placeholder="https://"
                value={button.url}
                onChange={(e) =>
                  setButtons((prev) => prev.map((b, i) => (i === index ? { ...b, url: e.target.value } : b)))
                }
              />
              <button
                type="button"
                className="icon-btn"
                onClick={() => setButtons((prev) => prev.filter((_, i) => i !== index))}
                aria-label="remove"
              >
                <Close size={14} />
              </button>
            </div>
          ))}

          <div className="composer-foot">
            <div style={{ position: 'relative' }}>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setAttachOpen((v) => !v)}
                aria-label={t('إرفاق', 'Attach')}
                title={t('إرفاق', 'Attach')}
              >
                <Paperclip size={18} />
              </button>
              {attachOpen ? (
                <div className="attach-menu">
                  <button
                    type="button"
                    onClick={() => {
                      setAttachOpen(false);
                      fileRef.current?.click();
                    }}
                  >
                    <ImageIcon size={15} /> {t('وسائط (صورة أو فيديو)', 'Media (image or video)')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAttachOpen(false);
                      setButtons((prev) => [...prev, { label: '', url: '' }].slice(0, 3));
                    }}
                    disabled={buttons.length >= 3}
                  >
                    <LinkIcon size={15} /> {t('إرفاق زر برابط', 'Attach a link button')}
                  </button>
                </div>
              ) : null}
            </div>

            <div style={{ display: 'none' }}>
              <Uploader value="" onChange={addMedia} accept="image/*,video/*" onBeforeUpload={checkVideo} />
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/*,video/*"
              hidden
              onChange={async (event) => {
                const file = event.target.files?.[0];
                event.target.value = '';
                if (!file) return;
                const problem = await checkVideo(file);
                if (problem) {
                  setError(problem);
                  return;
                }
                const { uploadFile } = await import('../lib/api.js');
                try {
                  const res = await uploadFile(file);
                  addMedia(res.url);
                } catch (err) {
                  setError(errorText(err.message, lang));
                }
              }}
            />

            <span className="small muted" style={{ flex: 1 }}>
              {media.length}/4 {t('وسائط', 'media')} · {buttons.length}/3 {t('أزرار', 'buttons')}
            </span>
            <button type="submit" className="btn btn-primary btn-sm" disabled={posting}>
              <Send size={15} /> {posting ? t('جارٍ النشر...', 'Publishing...') : t('نشر', 'Publish')}
            </button>
          </div>

          {error ? <p className="error-text">{error}</p> : null}
        </form>
      ) : null}

      {loading ? <p className="muted">{t('جارٍ التحميل...', 'Loading...')}</p> : null}
      {!loading && !posts.length ? <Empty text={t('لا توجد منشورات بعد.', 'No posts yet.')} /> : null}

      <div className="stack-lg">
        {posts.map((post) => (
          <PostCard key={post.id} post={post} onChanged={replacePost} onDeleted={removePost} />
        ))}
      </div>

      {!user ? (
        <div className="card" style={{ textAlign: 'center', marginTop: 16 }}>
          <p className="muted" style={{ marginTop: 0 }}>
            {t('سجّل الدخول للتفاعل مع المنشورات والتعليق عليها.', 'Sign in to react to and comment on posts.')}
          </p>
          <div className="row" style={{ gap: 10, justifyContent: 'center' }}>
            <Link to={PATHS.login} className="btn btn-primary btn-sm">
              {t('تسجيل الدخول', 'Sign in')}
            </Link>
            <Link to={PATHS.register} className="btn btn-ghost btn-sm">
              <Plus size={14} /> {t('إنشاء حساب', 'Create account')}
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}
