import { useEffect, useRef, useState } from 'react';
import { Close, Image as ImageIcon } from './icons.jsx';

export function Avatar({ user, size = 36, className = '' }) {
  const style = { width: size, height: size, fontSize: Math.max(12, size * 0.4) };
  if (user?.avatar) {
    return (
      <img
        className={`avatar ${className}`}
        style={style}
        src={user.avatar}
        alt={user.name || user.username || ''}
        loading="lazy"
      />
    );
  }
  const initial = (user?.name || user?.username || '?').trim().charAt(0);
  return (
    <div className={`avatar ${className}`} style={style}>
      <span className="avatar-fallback">{initial || '?'}</span>
    </div>
  );
}

export function Tag({ user }) {
  if (!user) return null;
  if (user.role === 'dev') {
    return <span className="tag tag-dev">{user.tag || 'المطور'}</span>;
  }
  if (user.tag) return <span className="tag tag-admin">{user.tag}</span>;
  return null;
}

export function Modal({ title, onClose, children, wide = false }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className="modal" style={wide ? { width: 'min(720px, 100%)' } : undefined} role="dialog" aria-modal="true">
        <div className="row-between" style={{ marginBottom: 14 }}>
          <h3 className="modal-title" style={{ margin: 0 }}>
            {title}
          </h3>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="close">
            <Close />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Field({ label, hint, children }) {
  return (
    <label className="field">
      {label ? <span className="label">{label}</span> : null}
      {children}
      {hint ? <span className="hint">{hint}</span> : null}
    </label>
  );
}

const EMOJIS = [
  '👍', '❤️', '🔥', '😍', '😂', '😮', '😢', '👏',
  '💜', '✨', '🎉', '🙏', '😎', '🤝', '💡', '⚡',
  '🚀', '✅', '👌', '🙌', '😅', '😊', '🤩', '💯',
  '🌟', '🎯', '🧠', '🛠️', '📱', '💻', '🌐', '📣'
];

export function EmojiPicker({ onPick, onClose }) {
  const [custom, setCustom] = useState('');
  const ref = useRef(null);

  useEffect(() => {
    const onDown = (e) => {
      if (ref.current && !ref.current.contains(e.target)) onClose?.();
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [onClose]);

  const submitCustom = (value) => {
    const cleaned = [...value].filter((ch) => ch.trim() && ch.codePointAt(0) > 100).slice(0, 3).join('');
    if (cleaned) onPick(cleaned);
  };

  return (
    <div className="emoji-panel" ref={ref}>
      {EMOJIS.map((emoji) => (
        <button key={emoji} type="button" onClick={() => onPick(emoji)} aria-label={emoji}>
          {emoji}
        </button>
      ))}
      <input
        className="input"
        style={{ gridColumn: '1 / -1', marginTop: 6, padding: '7px 10px', fontSize: 13 }}
        placeholder="أي إيموجي من لوحة المفاتيح"
        value={custom}
        onChange={(e) => setCustom(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            submitCustom(custom);
          }
        }}
      />
    </div>
  );
}

export function MediaGrid({ media = [] }) {
  if (!media.length) return null;
  return (
    <div className="post-media">
      {media.map((url) =>
        /\.(mp4|webm|mov)$/i.test(url) ? (
          <video key={url} src={url} controls preload="metadata" />
        ) : (
          <img key={url} src={url} alt="" loading="lazy" />
        )
      )}
    </div>
  );
}

export function HeroPhoto() {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div className="hero-photo hero-fallback" aria-hidden="true">
        Z
      </div>
    );
  }
  return (
    <img
      className="hero-photo"
      src="/hero.jpg"
      alt="Zenon"
      onError={() => setFailed(true)}
      draggable="false"
    />
  );
}

export function Empty({ text }) {
  return <div className="empty">{text}</div>;
}

export function ImageFallback({ url, alt = '', className = 'media-thumb' }) {
  const [failed, setFailed] = useState(false);
  if (!url || failed) {
    return (
      <div className={`${className} avatar`} style={{ borderRadius: 12, width: 74, height: 74 }}>
        <ImageIcon size={20} />
      </div>
    );
  }
  return <img className={className} src={url} alt={alt} loading="lazy" onError={() => setFailed(true)} />;
}

export function GirlFace({ className = '' }) {
  return (
    <svg className={`girl-svg ${className}`} viewBox="0 0 100 100" role="img" aria-label="Zenon assistant">
      <defs>
        <linearGradient id="hairGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#c084fc" />
          <stop offset="55%" stopColor="#a855f7" />
          <stop offset="100%" stopColor="#6b21a8" />
        </linearGradient>
        <linearGradient id="skinGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffe9df" />
          <stop offset="100%" stopColor="#fbd4c4" />
        </linearGradient>
        <radialGradient id="eyeGrad" cx="50%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#e879f9" />
          <stop offset="60%" stopColor="#9333ea" />
          <stop offset="100%" stopColor="#4c1d95" />
        </radialGradient>
      </defs>

      <g className="girl-hair">
        <path
          d="M50 8c-18 0-30 12-30 28 0 8-2 14-5 20 3-2 5-4 7-7 1 12-1 22-5 31 8-6 13-13 15-21 4 4 10 6 18 6s14-2 18-6c2 8 7 15 15 21-4-9-6-19-5-31 2 3 4 5 7 7-3-6-5-12-5-20 0-16-12-28-30-28z"
          fill="url(#hairGrad)"
        />
        <path d="M22 40c-3 12-2 24 3 34-6-2-10-6-13-11 3-8 6-15 10-23z" fill="#7e22ce" opacity="0.75" />
        <path d="M78 40c3 12 2 24-3 34 6-2 10-6 13-11-3-8-6-15-10-23z" fill="#7e22ce" opacity="0.75" />
      </g>

      <g className="girl-face">
        <path d="M32 52c0 13 8 23 18 23s18-10 18-23c0-14-8-24-18-24s-18 10-18 24z" fill="url(#skinGrad)" />
        <path d="M30 45c3-12 10-19 20-19s17 7 20 19c-4-8-11-12-20-12s-16 4-20 12z" fill="url(#hairGrad)" />
        <path d="M35 33c5 8 10 11 15 11s10-3 15-11c2 7 1 12-2 15-4 4-8 6-13 6s-9-2-13-6c-3-3-4-8-2-15z" fill="url(#hairGrad)" opacity="0.95" />

        <ellipse cx="37" cy="61" rx="5.4" ry="2.6" fill="#f472b6" opacity="0.35" />
        <ellipse cx="63" cy="61" rx="5.4" ry="2.6" fill="#f472b6" opacity="0.35" />

        <g className="girl-eye" style={{ transformBox: 'fill-box' }}>
          <ellipse cx="42" cy="53" rx="4.6" ry="5.4" fill="#fff" />
          <ellipse cx="42" cy="53.4" rx="3.4" ry="4.4" fill="url(#eyeGrad)" />
          <circle cx="43.2" cy="51.4" r="1.25" fill="#fff" />
        </g>
        <g className="girl-eye" style={{ transformBox: 'fill-box', animationDelay: '0.12s' }}>
          <ellipse cx="58" cy="53" rx="4.6" ry="5.4" fill="#fff" />
          <ellipse cx="58" cy="53.4" rx="3.4" ry="4.4" fill="url(#eyeGrad)" />
          <circle cx="59.2" cy="51.4" r="1.25" fill="#fff" />
        </g>

        <path d="M39 46.5q3-2.4 6 0" stroke="#7e22ce" strokeWidth="1.4" fill="none" strokeLinecap="round" />
        <path d="M55 46.5q3-2.4 6 0" stroke="#7e22ce" strokeWidth="1.4" fill="none" strokeLinecap="round" />
        <path d="M47 63.5q3 2.6 6 0" stroke="#c2405e" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        <path d="M50 55v3.5" stroke="#e3a898" strokeWidth="1" fill="none" strokeLinecap="round" />

        <path d="M31 84c2-8 9-13 19-13s17 5 19 13z" fill="#4c1d95" />
        <path d="M44 71c2 3 4 4 6 4s4-1 6-4l-6 7z" fill="#f8b4d9" opacity="0.6" />
        <circle cx="69" cy="37" r="2.6" fill="#f0abfc" stroke="#a855f7" strokeWidth="0.9" />
      </g>
    </svg>
  );
}
