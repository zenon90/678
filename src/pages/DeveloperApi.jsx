import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../lib/auth.jsx';
import { useI18n } from '../lib/i18n.jsx';
import { api, formatDate } from '../lib/api.js';
import { errorText } from '../lib/errors.js';
import { PATHS } from '../routes.js';
import { Copy, Key, Plus, Trash } from '../components/icons.jsx';
import { Empty } from '../components/ui.jsx';

const ORIGIN = typeof window !== 'undefined' ? window.location.origin : 'https://zenon.app';

function snippetsFor(key) {
  const base = ORIGIN;
  return [
    {
      lang: 'JavaScript',
      code: `// Zenon API — JavaScript (Node/browser)
const res = await fetch('${base}/api/sso/app?app_key=${key}');
const { app } = await res.json();
console.log('Zenon app owner:', app.owner?.username);

// Open the sign-in screen in a popup
window.open('${base}/sso?app_key=${key}&redirect_uri=' + encodeURIComponent(location.origin + '/callback'), 'zenon', 'width=460,height=680');`
    },
    {
      lang: 'TypeScript',
      code: `// Zenon API — TypeScript
type ZenonProfile = { id: string; username: string; name: string; avatar: string | null; url: string };

export async function exchangeZenonCode(code: string): Promise<ZenonProfile> {
  const res = await fetch('${base}/api/sso/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ app_key: '${key}', code })
  });
  if (!res.ok) throw new Error('Zenon sign-in failed');
  const data = (await res.json()) as { profile: ZenonProfile };
  return data.profile;
}`
    },
    {
      lang: 'Python',
      code: `# Zenon API — Python
import requests

APP_KEY = "${key}"
code = input("Zenon code: ")
r = requests.post("${base}/api/sso/token", json={"app_key": APP_KEY, "code": code}, timeout=10)
r.raise_for_status()
print(r.json()["profile"])`
    },
    {
      lang: 'PHP',
      code: `<?php
// Zenon API — PHP
$appKey = '${key}';
$code = $_GET['code'] ?? '';
$ctx = stream_context_create(['http' => [
  'method' => 'POST',
  'header' => "Content-Type: application/json\\r\\n",
  'content' => json_encode(['app_key' => $appKey, 'code' => $code]),
  'timeout' => 10,
]]);
$profile = json_decode(file_get_contents('${base}/api/sso/token', false, $ctx), true)['profile'];
echo $profile['username'];`
    },
    {
      lang: 'Java',
      code: `// Zenon API — Java 11+
var client = java.net.http.HttpClient.newHttpClient();
var body = "{\\"app_key\\":\\"${key}\\",\\"code\\":\\"" + code + "\\"}";
var req = java.net.http.HttpRequest.newBuilder(java.net.URI.create("${base}/api/sso/token"))
    .header("Content-Type", "application/json")
    .POST(java.net.http.HttpRequest.BodyPublishers.ofString(body)).build();
System.out.println(client.send(req, java.net.http.HttpResponse.BodyHandlers.ofString()).body());`
    },
    {
      lang: 'C#',
      code: `// Zenon API — C#
using var http = new HttpClient();
var payload = new StringContent(
    System.Text.Json.JsonSerializer.Serialize(new { app_key = "${key}", code }),
    System.Text.Encoding.UTF8, "application/json");
var res = await http.PostAsync("${base}/api/sso/token", payload);
Console.WriteLine(await res.Content.ReadAsStringAsync());`
    },
    {
      lang: 'Go',
      code: `// Zenon API — Go
payload, _ := json.Marshal(map[string]string{"app_key": "${key}", "code": code})
res, err := http.Post("${base}/api/sso/token", "application/json", bytes.NewReader(payload))
if err != nil { log.Fatal(err) }
defer res.Body.Close()
var out struct{ Profile map[string]any \`json:"profile"\` }
json.NewDecoder(res.Body).Decode(&out)
fmt.Println(out.Profile["username"])`
    },
    {
      lang: 'Ruby',
      code: `# Zenon API — Ruby
require "net/http"
require "json"
uri = URI("${base}/api/sso/token")
res = Net::HTTP.post(uri, { app_key: "${key}", code: code }.to_json, "Content-Type" => "application/json")
puts JSON.parse(res.body).dig("profile", "username")`
    },
    {
      lang: 'Kotlin',
      code: `// Zenon API — Kotlin (Android)
val body = JSONObject().put("app_key", "${key}").put("code", code).toString()
val request = Request.Builder().url("${base}/api/sso/token")
    .post(body.toRequestBody("application/json".toMediaType())).build()
OkHttpClient().newCall(request).enqueue(object : Callback {
    override fun onResponse(call: Call, response: Response) {
        println(response.body?.string())
    }
    override fun onFailure(call: Call, e: IOException) = e.printStackTrace()
})`
    }
  ];
}

export default function DeveloperApi() {
  const { t, lang } = useI18n();
  const { user, staff } = useAuth();
  const [keys, setKeys] = useState([]);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState('');
  const [openSnippet, setOpenSnippet] = useState(null);
  const [loading, setLoading] = useState(true);

  const allowed = staff || user?.devBadge === 'approved';

  useEffect(() => {
    if (!allowed) {
      setLoading(false);
      return;
    }
    api('/keys')
      .then((res) => setKeys(res.keys))
      .catch((err) => setError(errorText(err.message, lang)))
      .finally(() => setLoading(false));
  }, [allowed, lang]);

  const create = async (event) => {
    event.preventDefault();
    setError('');
    try {
      const res = await api('/keys', { method: 'POST', body: { name: name || 'Zenon App' } });
      setKeys([res.key, ...keys]);
      setName('');
    } catch (err) {
      setError(errorText(err.message, lang));
    }
  };

  const remove = async (keyId) => {
    if (!window.confirm(t('حذف هذا المفتاح؟', 'Delete this key?'))) return;
    try {
      await api(`/keys/${keyId}`, { method: 'DELETE' });
      setKeys(keys.filter((k) => k.id !== keyId));
    } catch (err) {
      setError(errorText(err.message, lang));
    }
  };

  const copy = async (text, tag) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(tag);
      setTimeout(() => setCopied(''), 1800);
    } catch {
      setCopied('');
    }
  };

  if (!user) {
    return (
      <div className="container narrow">
        <Empty text={t('سجّل الدخول للوصول إلى منصة API.', 'Sign in to access the API platform.')} />
        <Link to={PATHS.login} className="btn btn-primary">{t('تسجيل الدخول', 'Sign in')}</Link>
      </div>
    );
  }

  if (!allowed) {
    return (
      <div className="container narrow">
        <section className="card">
          <h2 style={{ marginTop: 0 }}>{t('منصة API للمبرمجين', 'Developer API platform')}</h2>
          <p className="muted">
            {t(
              'هذه المنصة متاحة لحسابات المبرمجين فقط. اطلب شارة مبرمج من ملفك الشخصي وسيتم مراجعة الطلب.',
              'This platform is available to developer accounts only. Request a developer badge from your profile and the request will be reviewed.'
            )}
          </p>
          <Link to={PATHS.profile(user.username)} className="btn btn-primary">
            {t('الذهاب إلى ملفي الشخصي', 'Go to my profile')}
          </Link>
        </section>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="section-head">
        <div>
          <h2>{t('منصة Zenon 90 API', 'Zenon 90 API platform')}</h2>
          <p className="muted" style={{ margin: '4px 0 0' }}>
            {t(
              'مفاتيح لتسجيل الدخول بحساب Zenon في المواقع والتطبيقات الأخرى.',
              'Keys for signing in with a Zenon account on other sites and apps.'
            )}
          </p>
        </div>
      </div>

      {error ? <p className="error-text">{error}</p> : null}

      <form className="card row wrap" style={{ gap: 10, alignItems: 'flex-end' }} onSubmit={create}>
        <label className="field" style={{ flex: 1, minWidth: 200 }}>
          <span className="label">{t('اسم التطبيق', 'Application name')}</span>
          <input className="input" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} placeholder="My App" />
        </label>
        <button type="submit" className="btn btn-primary">
          <Plus size={15} /> {t('إنشاء مفتاح', 'Create key')}
        </button>
      </form>

      {loading ? <p className="muted">{t('جارٍ التحميل...', 'Loading...')}</p> : null}

      <div className="stack-lg" style={{ marginTop: 18 }}>
        {keys.map((key) => (
          <section key={key.id} className="card">
            <div className="row wrap" style={{ justifyContent: 'space-between', gap: 10, alignItems: 'center' }}>
              <strong className="row" style={{ gap: 8, alignItems: 'center' }}>
                <Key size={16} /> {key.name}
              </strong>
              <span className="small muted">
                {formatDate(key.createdAt, lang)}
                {key.lastUsedAt ? ` · ${t('آخر استخدام', 'last used')} ${formatDate(key.lastUsedAt, lang)}` : ''}
              </span>
            </div>
            <div className="row wrap" style={{ gap: 8, marginTop: 10 }}>
              <code className="key-box">{key.key}</code>
              <button type="button" className="btn btn-soft btn-sm" onClick={() => copy(key.key, key.id)}>
                <Copy size={14} /> {copied === key.id ? t('تم النسخ', 'Copied') : t('نسخ', 'Copy')}
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpenSnippet(openSnippet === key.id ? null : key.id)}>
                {openSnippet === key.id ? t('إخفاء الأكواد', 'Hide code') : t('الكود البرمجي', 'Integration code')}
              </button>
              <button type="button" className="btn btn-ghost btn-sm danger" onClick={() => remove(key.id)}>
                <Trash size={14} /> {t('حذف', 'Delete')}
              </button>
            </div>

            <p className="small muted" style={{ marginTop: 10 }}>
              {t('رابط تسجيل الدخول:', 'Sign-in URL:')}{' '}
              <code className="inline-code">{`${ORIGIN}/sso?app_key=${key.key}&redirect_uri=YOUR_CALLBACK`}</code>
            </p>

            {openSnippet === key.id ? (
              <div className="stack" style={{ marginTop: 12 }}>
                {snippetsFor(key.key).map((snippet) => (
                  <div key={snippet.lang} className="code-card">
                    <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong className="small">{snippet.lang}</strong>
                      <button type="button" className="btn btn-ghost btn-xs" onClick={() => copy(snippet.code, snippet.lang)}>
                        <Copy size={12} /> {copied === snippet.lang ? t('تم النسخ', 'Copied') : t('نسخ', 'Copy')}
                      </button>
                    </div>
                    <pre className="code-block">{snippet.code}</pre>
                  </div>
                ))}
              </div>
            ) : null}
          </section>
        ))}
        {!keys.length && !loading ? <Empty text={t('لا توجد مفاتيح بعد.', 'No keys yet.')} /> : null}
      </div>
    </div>
  );
}
