import { useRef, useState } from 'react';
import { uploadFile } from '../lib/api.js';
import { useI18n } from '../lib/i18n.jsx';
import { errorText } from '../lib/errors.js';
import { Image as ImageIcon, Paperclip, Trash, Video } from './icons.jsx';

export function readVideoDuration(file) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.onloadedmetadata = () => {
      URL.revokeObjectURL(url);
      resolve(Number.isFinite(video.duration) ? video.duration : 0);
    };
    video.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(0);
    };
    video.src = url;
  });
}

export function Uploader({
  value,
  onChange,
  accept = 'image/*',
  label,
  hint,
  compact = false,
  onBeforeUpload
}) {
  const { t, lang } = useI18n();
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const pick = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setError('');
    if (onBeforeUpload) {
      const problem = await onBeforeUpload(file);
      if (problem) {
        setError(problem);
        return;
      }
    }
    setBusy(true);
    try {
      const res = await uploadFile(file);
      onChange(res.url);
    } catch (err) {
      setError(errorText(err.message, lang));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="uploader">
      <div className="row" style={{ gap: 10 }}>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => inputRef.current?.click()} disabled={busy}>
          {compact ? <Paperclip size={15} /> : accept.includes('video') ? <Video size={15} /> : <ImageIcon size={15} />}
          {busy ? t('جارٍ الرفع...', 'Uploading...') : label || t('اختيار ملف', 'Choose file')}
        </button>
        {value ? (
          <button type="button" className="icon-btn" onClick={() => onChange('')} aria-label={t('حذف', 'Remove')}>
            <Trash size={15} />
          </button>
        ) : null}
      </div>
      <input ref={inputRef} type="file" accept={accept} hidden onChange={pick} />
      {value && !accept.includes('apk') && !value.endsWith('.apk') ? (
        <div className="upload-preview">
          {/\.(mp4|webm|mov)$/i.test(value) ? <video src={value} muted /> : <img src={value} alt="" />}
        </div>
      ) : null}
      {value && value.endsWith('.apk') ? (
        <a className="small" href={value} target="_blank" rel="noreferrer noopener">
          {t('ملف APK مرفوع', 'APK file uploaded')}
        </a>
      ) : null}
      {hint ? <span className="hint">{hint}</span> : null}
      {error ? <span className="error-text">{error}</span> : null}
    </div>
  );
}
