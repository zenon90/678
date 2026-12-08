export async function api(path, options = {}) {
  const opts = { method: options.method || 'GET', credentials: 'include', headers: {} };
  if (options.body instanceof FormData) {
    opts.body = options.body;
  } else if (options.body !== undefined) {
    opts.headers['Content-Type'] = 'application/json';
    opts.body = JSON.stringify(options.body);
  }
  const res = await fetch(`/api${path}`, opts);
  let json = null;
  try {
    json = await res.json();
  } catch {
    json = null;
  }
  if (!res.ok || json?.ok === false) {
    const err = new Error(json?.error || `http_${res.status}`);
    err.status = res.status;
    err.data = json;
    throw err;
  }
  return json;
}

export async function uploadFile(file) {
  const form = new FormData();
  form.append('file', file);
  return api('/upload', { method: 'POST', body: form });
}

export function timeAgo(timestamp, lang = 'ar') {
  const diff = Math.max(0, Date.now() - Number(timestamp || 0));
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (lang === 'en') {
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 30) return `${days}d ago`;
    return new Date(timestamp).toLocaleDateString('en');
  }
  if (mins < 1) return 'الآن';
  if (mins < 60) return `قبل ${mins} دقيقة`;
  if (hours < 24) return `قبل ${hours} ساعة`;
  if (days < 30) return `قبل ${days} يوم`;
  return new Date(timestamp).toLocaleDateString('ar');
}

export function formatDate(timestamp, lang = 'ar') {
  return new Date(Number(timestamp || Date.now())).toLocaleDateString(lang === 'en' ? 'en' : 'ar', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
}
