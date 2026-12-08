import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../lib/auth.jsx';
import { useI18n } from '../lib/i18n.jsx';
import { api } from '../lib/api.js';
import { PATHS } from '../routes.js';
import { Avatar } from './ui.jsx';
import { GirlFace } from './ui.jsx';
import {
  ArrowStart, Bell, Check, Close, Download, Globe, Home, Key, Layers, Login, Logout, Megaphone,
  Menu, Mic, Pause, Play, Send, Shield, Sparkles, User, Users, Whatsapp, Telegram, Gmail, Facebook,
  Instagram, Volume
} from './icons.jsx';

export const SOCIAL_LINKS = [
  { key: 'whatsapp', label: 'WhatsApp', url: 'https://wa.me/201117092028', Icon: Whatsapp },
  { key: 'telegram', label: 'Telegram', url: 'https://t.me/201117092028', Icon: Telegram },
  { key: 'gmail', label: 'Gmail', url: 'mailto:zenon.90x@gmail.com', Icon: Gmail },
  { key: 'facebook', label: 'Facebook', url: 'https://www.facebook.com/share/1Lvm3GtkkZ/', Icon: Facebook },
  { key: 'instagram', label: 'Instagram', url: 'https://www.instagram.com/zenon_v90?hvrq=NGg5OG9hYXIwNWJ3', Icon: Instagram }
];

function isNativeApp() {
  return Boolean(window.Capacitor?.isNativePlatform?.());
}

export function TopBar({ onMenu }) {
  const { user } = useAuth();
  const { t } = useI18n();
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <div className="topbar-start">
          <button type="button" className="icon-btn" onClick={onMenu} aria-label={t('القائمة', 'Menu')}>
            <Menu />
          </button>
          <Link to={PATHS.home} className="brand">
            <span className="brand-mark">Z</span>
            <span>Zenon</span>
          </Link>
        </div>
        <div className="topbar-end">
          <Link
            to={user ? PATHS.profile(user.username) : PATHS.login}
            className="avatar-btn"
            aria-label={t('الملف الشخصي', 'Profile')}
          >
            <Avatar user={user} size={38} />
          </Link>
        </div>
      </div>
    </header>
  );
}

export function Sidebar({ open, onClose }) {
  const { user, staff, logout } = useAuth();
  const { t, lang, setLang } = useI18n();
  const location = useLocation();
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    onClose?.();
  }, [location.pathname]);

  if (!open) return null;

  const links = [
    { to: PATHS.home, label: t('القائمة الرئيسية', 'Home'), Icon: Home },
    { to: PATHS.updates, label: t('قناة التحديثات', 'Updates channel'), Icon: Megaphone },
    { to: PATHS.works, label: t('أعمال المطور', 'Developer works'), Icon: Layers },
    { to: PATHS.collab, label: t('أعمال التعاون', 'Collaborations'), Icon: Users },
    { to: PATHS.services, label: t('الخدمات', 'Services'), Icon: Sparkles },
    { to: PATHS.delivered, label: t('خدمات تم تقديمها', 'Delivered services'), Icon: Check },
    { to: PATHS.contact, label: t('تواصل مع المطور مباشرة', 'Contact the developer'), Icon: Bell }
  ];

  const download = () => {
    setDownloading(true);
    window.location.href = '/api/app/download';
    setTimeout(() => setDownloading(false), 2500);
  };

  return (
    <>
      <div className="overlay" onClick={onClose} />
      <aside className="sidebar">
        <div className="row-between">
          <Link to={PATHS.home} className="brand">
            <span className="brand-mark">Z</span>
            <span>Zenon</span>
          </Link>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="close">
            <Close />
          </button>
        </div>

        {user ? (
          <Link to={PATHS.profile(user.username)} className="sidebar-user">
            <Avatar user={user} size={40} />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 600, fontSize: 14 }}>{user.name}</div>
              <div className="small muted">@{user.username}</div>
            </div>
          </Link>
        ) : (
          <div className="stack">
            <Link to={PATHS.login} className="btn btn-primary btn-block">
              <Login size={16} /> {t('تسجيل الدخول', 'Sign in')}
            </Link>
            <Link to={PATHS.register} className="btn btn-ghost btn-block">
              {t('إنشاء حساب', 'Create account')}
            </Link>
          </div>
        )}

        <div className="sidebar-sep" />
        <nav className="nav">
          {links.map(({ to, label, Icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
              <span className="nav-ico">
                <Icon />
              </span>
              {label}
            </NavLink>
          ))}
        </nav>

        {staff ? (
          <>
            <div className="sidebar-sep" />
            <NavLink to={PATHS.admin} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
              <span className="nav-ico">
                <Shield />
              </span>
              {t('لوحة التحكم', 'Control panel')}
            </NavLink>
          </>
        ) : null}

        {user && (user.role === 'dev' || user.devBadge === 'approved') ? (
          <NavLink to={PATHS.api} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
            <span className="nav-ico">
              <Key />
            </span>
            {t('منصة المطورين API', 'Developer API')}
          </NavLink>
        ) : null}

        <div className="sidebar-sep" />
        {!isNativeApp() ? (
          <button type="button" className="btn btn-primary btn-block" onClick={download} disabled={downloading}>
            <Download size={16} />
            {downloading ? t('جارٍ التحميل...', 'Downloading...') : t('تحميل التطبيق', 'Download the app')}
          </button>
        ) : null}

        <div className="sidebar-foot">
          <button
            type="button"
            className="btn btn-ghost btn-block"
            onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
          >
            <Globe size={16} />
            {lang === 'ar' ? 'English' : 'العربية'}
          </button>
          {user ? (
            <>
              <Link to={PATHS.profile(user.username)} className="btn btn-ghost btn-block">
                <User size={16} /> {t('ملفي الشخصي', 'My profile')}
              </Link>
              <button type="button" className="btn btn-ghost btn-block" onClick={logout}>
                <Logout size={16} /> {t('تسجيل الخروج', 'Sign out')}
              </button>
            </>
          ) : null}
        </div>
      </aside>
    </>
  );
}

export function Footer() {
  const { t } = useI18n();
  return (
    <footer className="footer">
      <div className="container">
        <div className="social-row">
          {SOCIAL_LINKS.map(({ key, label, url, Icon }) => (
            <a
              key={key}
              className="social-btn"
              href={url}
              target={url.startsWith('mailto:') ? undefined : '_blank'}
              rel="noreferrer noopener"
              aria-label={label}
              title={label}
            >
              <Icon />
            </a>
          ))}
        </div>
        <div className="copyright">
          {t('جميع الحقوق محفوظة zenon 90 ®', 'All rights reserved zenon 90 ®')}
        </div>
        <div className="legal-row">
          <a href="https://zenon90.github.io/profile/" target="_blank" rel="noreferrer noopener">
            {t('عن المطور', 'About the developer')}
          </a>
          <span>|</span>
          <a href="https://zenon90.github.io/hubing/" target="_blank" rel="noreferrer noopener">
            {t('سياسة الخدمة', 'Service policy')}
          </a>
        </div>
      </div>
    </footer>
  );
}

export function MusicPlayer() {
  const { t } = useI18n();
  const audioRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = 0.45;
    const tryPlay = () => {
      audio
        .play()
        .then(() => setPlaying(true))
        .catch(() => setPlaying(false));
    };
    tryPlay();
    const onFirstGesture = () => {
      if (audio.paused && !unavailable) tryPlay();
      document.removeEventListener('pointerdown', onFirstGesture);
    };
    document.addEventListener('pointerdown', onFirstGesture);
    return () => document.removeEventListener('pointerdown', onFirstGesture);
  }, [unavailable]);

  const toggle = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      audio
        .play()
        .then(() => setPlaying(true))
        .catch(() => setUnavailable(true));
    } else {
      audio.pause();
      setPlaying(false);
    }
  };

  return (
    <>
      <audio
        ref={audioRef}
        src="/audio.mp3"
        loop
        preload="none"
        onError={() => setUnavailable(true)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      <button
        type="button"
        className="round-btn"
        onClick={toggle}
        aria-label={playing ? t('إيقاف الأغنية', 'Pause music') : t('تشغيل الأغنية', 'Play music')}
        title={unavailable ? t('أضف audio.mp3 إلى مجلد public', 'Add audio.mp3 to the public folder') : undefined}
        style={unavailable ? { opacity: 0.45 } : undefined}
      >
        {playing ? <Pause size={17} /> : <Play size={17} />}
      </button>
    </>
  );
}

function pickVoice(lang) {
  if (!('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  const wanted = lang === 'en' ? ['en'] : ['ar'];
  const pool = voices.filter((v) => wanted.some((w) => v.lang.toLowerCase().startsWith(w)));
  const female = pool.find((v) =>
    /female|woman|salma|hoda|laila|amira|zira|samantha|susan|karen|google/i.test(v.name)
  );
  return female || pool[0] || null;
}

export function AssistantWidget() {
  const { t, lang } = useI18n();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceOn, setVoiceOn] = useState(true);
  const [messages, setMessages] = useState([]);
  const bodyRef = useRef(null);
  const recognitionRef = useRef(null);

  const welcome = t(
    `أهلاً ${user?.name || 'بك'}، أنا زينة مساعدة Zenon. كيف أقدر أساعدك؟`,
    `Hi ${user?.name || 'there'}, I'm Zina from Zenon. How can I help?`
  );

  useEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
  }, [messages, open]);

  const speak = (text) => {
    if (!voiceOn || !('speechSynthesis' in window)) return;
    const utterance = new SpeechSynthesisUtterance(text);
    const voice = pickVoice(lang);
    if (voice) utterance.voice = voice;
    utterance.lang = voice?.lang || (lang === 'ar' ? 'ar-SA' : 'en-US');
    utterance.pitch = 1.14;
    utterance.rate = 1.02;
    utterance.volume = 1;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  };

  const send = async (text) => {
    const value = String(text || '').trim();
    if (!value || busy) return;
    const nextMessages = [...messages, { role: 'user', text: value }];
    setMessages(nextMessages);
    setInput('');
    setBusy(true);
    try {
      const res = await api('/assistant/chat', {
        method: 'POST',
        body: { lang, messages: nextMessages.map((m) => ({ role: m.role, text: m.text })) }
      });
      setMessages([...nextMessages, { role: 'model', text: res.reply }]);
      speak(res.reply);
    } catch (err) {
      const message =
        err.message === 'assistant_not_configured'
          ? t('لم يتم إعداد مفتاح Gemini بعد. أضفه من لوحة التحكم.', 'The Gemini key is not configured yet. Add it in the control panel.')
          : t('حدث خطأ في الاتصال، جرّب مرة أخرى.', 'Connection error, please try again.');
      setMessages([...nextMessages, { role: 'model', text: message, error: true }]);
    } finally {
      setBusy(false);
    }
  };

  const startListening = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      setMessages((prev) => [
        ...prev,
        { role: 'model', text: t('المتصفح لا يدعم الإدخال الصوتي.', 'This browser does not support voice input.'), error: true }
      ]);
      return;
    }
    const recognition = new SR();
    recognition.lang = lang === 'ar' ? 'ar-SA' : 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) send(transcript);
    };
    recognition.onend = () => setListening(false);
    recognition.onerror = () => setListening(false);
    recognitionRef.current = recognition;
    setListening(true);
    recognition.start();
  };

  if (!open) {
    return (
      <button
        type="button"
        className="round-btn assistant-btn"
        onClick={() => setOpen(true)}
        aria-label={t('المساعدة الذكية', 'Smart assistant')}
        title={t('المساعدة الذكية', 'Smart assistant')}
      >
        <GirlFace />
      </button>
    );
  }

  return (
    <div className="assistant-panel">
      <div className="assistant-head">
        <div style={{ width: 42, height: 42, borderRadius: '50%', overflow: 'hidden', background: '#1c0b31' }}>
          <GirlFace />
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 700, fontSize: 14.5 }}>{t('زينة', 'Zina')}</div>
          <div className="small muted">{t('مساعدة Zenon الذكية', 'Zenon smart assistant')}</div>
        </div>
        <button
          type="button"
          className="icon-btn"
          style={{ width: 34, height: 34 }}
          onClick={() => setVoiceOn((v) => !v)}
          aria-label={t('الصوت', 'Voice')}
          title={voiceOn ? t('إيقاف الصوت', 'Mute voice') : t('تشغيل الصوت', 'Unmute voice')}
        >
          <Volume size={16} style={voiceOn ? undefined : { opacity: 0.4 }} />
        </button>
        <button type="button" className="icon-btn" style={{ width: 34, height: 34 }} onClick={() => setOpen(false)} aria-label="close">
          <Close size={16} />
        </button>
      </div>

      <div className="assistant-body" ref={bodyRef}>
        <div className="bubble bot">{welcome}</div>
        {messages.map((m, index) => (
          <div key={index} className={`bubble ${m.role === 'user' ? 'me' : 'bot'}`} style={m.error ? { opacity: 0.75 } : undefined}>
            {m.text}
          </div>
        ))}
        {busy ? <div className="bubble bot">...</div> : null}
      </div>

      <form
        className="assistant-input"
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
      >
        <button
          type="button"
          className={`icon-btn ${listening ? 'mic-live' : ''}`}
          onClick={startListening}
          aria-label={t('التحدث بالصوت', 'Talk')}
          title={t('التحدث بالصوت', 'Talk')}
        >
          <Mic size={17} />
        </button>
        <input
          className="input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t('اكتب سؤالك...', 'Ask anything...')}
        />
        <button type="submit" className="icon-btn" disabled={busy} aria-label={t('إرسال', 'Send')}>
          <Send size={17} />
        </button>
      </form>
    </div>
  );
}

export function FloatingControls() {
  return (
    <div className="fab-stack">
      <AssistantWidget />
      <MusicPlayer />
    </div>
  );
}

export function BackLink({ to, children }) {
  return (
    <Link to={to} className="row small" style={{ gap: 6, marginBottom: 10 }}>
      <ArrowStart size={14} /> {children}
    </Link>
  );
}
