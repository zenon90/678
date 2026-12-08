import express from 'express';
import multer from 'multer';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import {
  data, persist, id, now, publicUser, userById, userByUsername, findUser, newSession, dropSession,
  userByToken, hashPassword, verifyPassword, slugUsername, DEV_EMAIL, SOCIAL, UPLOAD_DIR, DATA_DIR
} from './store.js';
import { askAssistant } from './ai.js';
import { sendVerificationCode } from './mail.js';

const app = express();
const PORT = Number(process.env.PORT || 3000);
const COOKIE = 'zenon_session';
const FIREBASE_PROJECT = process.env.FIREBASE_PROJECT_ID || 'zenon90-ebeb1';

app.set('trust proxy', 1);
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: false }));
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

/* ------------------------------ helpers ------------------------------ */

function readCookie(req, name) {
  const raw = req.headers.cookie || '';
  for (const part of raw.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    if (part.slice(0, idx).trim() === name) return decodeURIComponent(part.slice(idx + 1).trim());
  }
  return '';
}

function currentUser(req) {
  const token = readCookie(req, COOKIE);
  const user = userByToken(token);
  if (!user) return null;
  if (user.banned) return null;
  return user;
}

function setSession(res, userId) {
  const token = newSession(userId);
  res.cookie(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production' && req0ProtocolSecure(res),
    maxAge: 1000 * 60 * 60 * 24 * 120,
    path: '/'
  });
  return token;
}

function req0ProtocolSecure(res) {
  return Boolean(res.req?.secure) || String(res.req?.headers?.['x-forwarded-proto'] || '').includes('https');
}

function fail(res, status, error, extra = {}) {
  return res.status(status).json({ ok: false, error, ...extra });
}

function str(value, max = 500) {
  return String(value ?? '').trim().slice(0, max);
}

const stripEmoji = (value) => String(value || '').replace(/[\p{Extended_Pictographic}\uFE0F\u200D\u20E3]/gu, '');
const USERNAME_RE = /^[a-z0-9_]{3,15}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function requireAuth(req, res, next) {
  const user = currentUser(req);
  if (!user) return fail(res, 401, 'auth_required');
  req.user = user;
  next();
}

function requireStaff(req, res, next) {
  requireAuth(req, res, () => {
    if (req.user.role !== 'dev' && req.user.role !== 'admin') return fail(res, 403, 'staff_only');
    next();
  });
}

function requireDev(req, res, next) {
  requireAuth(req, res, () => {
    if (req.user.role !== 'dev') return fail(res, 403, 'developer_only');
    next();
  });
}

function isDevBadge(user) {
  return user && (user.role === 'dev' || user.devBadge === 'approved');
}

const otpThrottle = new Map();
function issueOtp(email, purpose, extra = {}) {
  const key = `${email}:${purpose}`;
  const last = otpThrottle.get(key) || 0;
  if (Date.now() - last < 45 * 1000) return { throttled: true };
  otpThrottle.set(key, Date.now());
  const code = String(crypto.randomInt(100000, 1000000));
  const db = data();
  db.otps = db.otps.filter((o) => !(o.email === email && o.purpose === purpose));
  const record = { id: id(), email, code, purpose, attempts: 0, expiresAt: now() + 10 * 60 * 1000, ...extra };
  db.otps.push(record);
  persist();
  return { record, code };
}

function consumeOtp(email, code, purpose) {
  const db = data();
  const record = db.otps.find((o) => o.email === email && o.purpose === purpose);
  if (!record) return { error: 'code_not_found' };
  if (record.expiresAt < now()) return { error: 'code_expired' };
  if (record.attempts >= 6) return { error: 'too_many_attempts' };
  if (String(record.code) !== String(code)) {
    record.attempts += 1;
    persist();
    return { error: 'code_invalid' };
  }
  db.otps = db.otps.filter((o) => o !== record);
  persist();
  return { record };
}

/* ------------------------------ auth ------------------------------ */

app.post('/api/auth/register/request-code', async (req, res) => {
  const email = str(req.body?.email, 120).toLowerCase();
  if (!EMAIL_RE.test(email)) return fail(res, 400, 'invalid_email');
  if (findUser((u) => u.email.toLowerCase() === email)) return fail(res, 409, 'email_taken');
  const issued = issueOtp(email, 'signup');
  if (issued.throttled) return fail(res, 429, 'wait_before_resend');
  const delivery = await sendVerificationCode(email, issued.code, 'signup');
  res.json({
    ok: true,
    delivered: delivery.delivered,
    delivery: delivery.delivered ? 'email' : delivery.reason,
    code: delivery.delivered ? undefined : issued.code
  });
});

app.post('/api/auth/register/verify', (req, res) => {
  const email = str(req.body?.email, 120).toLowerCase();
  const code = str(req.body?.code, 10);
  const username = slugUsername(req.body?.username);
  const password = String(req.body?.password || '');
  if (!EMAIL_RE.test(email)) return fail(res, 400, 'invalid_email');
  if (!USERNAME_RE.test(username)) return fail(res, 400, 'invalid_username');
  if (password.length < 8) return fail(res, 400, 'weak_password');
  if (findUser((u) => u.username.toLowerCase() === username)) return fail(res, 409, 'username_taken');
  if (findUser((u) => u.email.toLowerCase() === email)) return fail(res, 409, 'email_taken');
  const check = consumeOtp(email, code, 'signup');
  if (check.error) return fail(res, 400, check.error);
  const user = {
    id: id(),
    email,
    username,
    name: stripEmoji(str(req.body?.name, 60)).slice(0, 35) || username,
    bio: '',
    avatar: '',
    passwordHash: hashPassword(password),
    provider: 'email',
    role: 'user',
    banned: false,
    tag: '',
    devBadge: 'none',
    createdAt: now()
  };
  data().users.push(user);
  persist();
  setSession(res, user.id);
  res.json({ ok: true, user: publicUser(user, user) });
});

app.post('/api/auth/login', (req, res) => {
  const identifier = str(req.body?.identifier, 120).toLowerCase();
  const password = String(req.body?.password || '');
  const user = findUser((u) => u.email.toLowerCase() === identifier || u.username.toLowerCase() === identifier);
  if (!user || !verifyPassword(password, user.passwordHash)) return fail(res, 401, 'invalid_credentials');
  if (user.banned) return fail(res, 403, 'account_banned');
  setSession(res, user.id);
  res.json({ ok: true, user: publicUser(user, user) });
});

app.post('/api/auth/logout', (req, res) => {
  dropSession(readCookie(req, COOKIE));
  res.clearCookie(COOKIE, { path: '/' });
  res.json({ ok: true });
});

app.get('/api/auth/me', (req, res) => {
  const user = currentUser(req);
  if (!user) return res.json({ ok: true, user: null });
  res.json({ ok: true, user: publicUser(user, user), staff: user.role === 'dev' || user.role === 'admin' });
});

app.post('/api/auth/forgot/request', async (req, res) => {
  const email = str(req.body?.email, 120).toLowerCase();
  if (!EMAIL_RE.test(email)) return fail(res, 400, 'invalid_email');
  const user = findUser((u) => u.email.toLowerCase() === email);
  if (!user) return fail(res, 404, 'account_not_found');
  const issued = issueOtp(email, 'reset');
  if (issued.throttled) return fail(res, 429, 'wait_before_resend');
  const delivery = await sendVerificationCode(email, issued.code, 'reset');
  res.json({
    ok: true,
    delivered: delivery.delivered,
    delivery: delivery.delivered ? 'email' : delivery.reason,
    code: delivery.delivered ? undefined : issued.code
  });
});

app.post('/api/auth/forgot/reset', (req, res) => {
  const email = str(req.body?.email, 120).toLowerCase();
  const code = str(req.body?.code, 10);
  const password = String(req.body?.password || '');
  if (password.length < 8) return fail(res, 400, 'weak_password');
  const user = findUser((u) => u.email.toLowerCase() === email);
  if (!user) return fail(res, 404, 'account_not_found');
  const check = consumeOtp(email, code, 'reset');
  if (check.error) return fail(res, 400, check.error);
  user.passwordHash = hashPassword(password);
  persist();
  setSession(res, user.id);
  res.json({ ok: true, user: publicUser(user, user) });
});

const JWKS = createRemoteJWKSet(
  new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com')
);

app.post('/api/auth/firebase', async (req, res) => {
  const idToken = str(req.body?.idToken, 4000);
  if (!idToken) return fail(res, 400, 'missing_token');
  let payload;
  try {
    const verified = await jwtVerify(idToken, JWKS, {
      issuer: `https://securetoken.google.com/${FIREBASE_PROJECT}`,
      audience: FIREBASE_PROJECT
    });
    payload = verified.payload;
  } catch (err) {
    console.error('[auth] firebase verify failed:', err.message);
    return fail(res, 401, 'invalid_token');
  }
  const email = String(payload.email || '').toLowerCase();
  if (!email) return fail(res, 400, 'missing_email');
  const existing = findUser((u) => u.email.toLowerCase() === email);
  if (existing) {
    if (existing.banned) return fail(res, 403, 'account_banned');
    setSession(res, existing.id);
    return res.json({ ok: true, user: publicUser(existing, existing) });
  }
  const issued = issueOtp(email, 'social', {
    name: String(payload.name || '').slice(0, 35),
    avatar: String(payload.picture || '').slice(0, 500),
    provider: String(payload.firebase?.sign_in_provider || 'social')
  });
  if (issued.throttled) return fail(res, 429, 'wait_before_resend');
  res.json({ ok: true, needsSetup: true, setupToken: issued.record.id, email });
});

app.post('/api/auth/firebase/complete', (req, res) => {
  const setupToken = str(req.body?.setupToken, 40);
  const username = slugUsername(req.body?.username);
  const password = String(req.body?.password || '');
  const record = data().otps.find((o) => o.id === setupToken && o.purpose === 'social');
  if (!record) return fail(res, 400, 'setup_expired');
  if (!USERNAME_RE.test(username)) return fail(res, 400, 'invalid_username');
  if (password.length < 8) return fail(res, 400, 'weak_password');
  if (findUser((u) => u.username.toLowerCase() === username)) return fail(res, 409, 'username_taken');
  const user = {
    id: id(),
    email: record.email,
    username,
    name: record.name || username,
    bio: '',
    avatar: record.avatar || '',
    passwordHash: hashPassword(password),
    provider: record.provider || 'social',
    role: 'user',
    banned: false,
    tag: '',
    devBadge: 'none',
    createdAt: now()
  };
  data().users.push(user);
  data().otps = data().otps.filter((o) => o !== record);
  persist();
  setSession(res, user.id);
  res.json({ ok: true, user: publicUser(user, user) });
});

/* ------------------------------ users ------------------------------ */

app.get('/api/users/:username', (req, res) => {
  const viewer = currentUser(req);
  const user = userByUsername(req.params.username);
  if (!user) return fail(res, 404, 'user_not_found');
  const posts = data().posts.filter((p) => p.authorId === user.id).length;
  const comments = data().comments.filter((c) => c.userId === user.id).length;
  res.json({ ok: true, user: publicUser(user, viewer), stats: { posts, comments } });
});

app.patch('/api/users/me', requireAuth, (req, res) => {
  const user = req.user;
  if (req.body?.name !== undefined) {
    const name = stripEmoji(str(req.body.name, 60)).trim();
    if (!name) return fail(res, 400, 'invalid_name');
    user.name = name.slice(0, 35);
  }
  if (req.body?.username !== undefined) {
    const username = slugUsername(req.body.username);
    if (!USERNAME_RE.test(username)) return fail(res, 400, 'invalid_username');
    const clash = findUser((u) => u.username.toLowerCase() === username && u.id !== user.id);
    if (clash) return fail(res, 409, 'username_taken');
    user.username = username;
  }
  if (req.body?.bio !== undefined) user.bio = str(req.body.bio, 75);
  if (req.body?.avatar !== undefined) user.avatar = str(req.body.avatar, 500);
  if (req.body?.tag !== undefined && user.role === 'dev') user.tag = stripEmoji(str(req.body.tag, 24)).slice(0, 24);
  persist();
  res.json({ ok: true, user: publicUser(user, user) });
});

app.post('/api/users/me/dev-badge', requireAuth, (req, res) => {
  const user = req.user;
  if (user.role === 'dev' || user.devBadge === 'approved') return fail(res, 400, 'already_developer');
  user.devBadge = 'pending';
  persist();
  res.json({ ok: true, devBadge: 'pending' });
});

app.get('/api/users/me/messages', requireAuth, (req, res) => {
  const list = data()
    .messages.filter((m) => m.toId === req.user.id)
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 50);
  data().messages.forEach((m) => {
    if (m.toId === req.user.id) m.read = true;
  });
  persist();
  res.json({ ok: true, messages: list });
});

/* ------------------------------ uploads ------------------------------ */

const ALLOWED = new Set([
  'image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif',
  'video/mp4', 'video/webm', 'video/quicktime',
  'application/vnd.android.package-archive', 'application/octet-stream'
]);

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => {
      fs.mkdirSync(UPLOAD_DIR, { recursive: true });
      cb(null, UPLOAD_DIR);
    },
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase().replace(/[^.a-z0-9]/g, '').slice(0, 6) || '.bin';
      cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`);
    }
  }),
  limits: { fileSize: 80 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED.has(file.mimetype) && ext !== '.apk') return cb(new Error('unsupported_file'));
    cb(null, true);
  }
});

app.post('/api/upload', requireAuth, (req, res) => {
  upload.single('file')(req, res, (err) => {
    if (err) {
      const code = err.code === 'LIMIT_FILE_SIZE' ? 'file_too_large' : 'upload_failed';
      return fail(res, 400, code);
    }
    if (!req.file) return fail(res, 400, 'no_file');
    res.json({ ok: true, url: `/media/${req.file.filename}`, size: req.file.size, mime: req.file.mimetype });
  });
});

app.get('/media/:name', (req, res) => {
  const name = path.basename(req.params.name);
  const file = path.join(UPLOAD_DIR, name);
  if (!fs.existsSync(file)) return fail(res, 404, 'not_found');
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.sendFile(file);
});

/* ------------------------------ channel ------------------------------ */

function reactionSummary(post) {
  const counts = new Map();
  for (const r of post.reactions) counts.set(r.emoji, (counts.get(r.emoji) || 0) + 1);
  return [...counts.entries()].map(([emoji, count]) => ({ emoji, count }));
}

function postView(post, viewer) {
  const author = userById(post.authorId);
  const comments = data().comments.filter((c) => c.postId === post.id).sort((a, b) => a.createdAt - b.createdAt);
  return {
    id: post.id,
    body: post.body,
    media: post.media || [],
    buttons: post.buttons || [],
    createdAt: post.createdAt,
    author: publicUser(author, viewer),
    reactions: post.reactions.map((r) => ({ emoji: r.emoji, user: publicUser(userById(r.userId), viewer) })).filter((r) => r.user),
    reactionSummary: reactionSummary(post),
    myReaction: viewer ? post.reactions.find((r) => r.userId === viewer.id)?.emoji || null : null,
    comments: comments.map((c) => ({ id: c.id, body: c.body, createdAt: c.createdAt, user: publicUser(userById(c.userId), viewer) })),
    commentCount: comments.length
  };
}

app.get('/api/posts', (req, res) => {
  const viewer = currentUser(req);
  const posts = [...data().posts].sort((a, b) => b.createdAt - a.createdAt).slice(0, 60);
  res.json({ ok: true, posts: posts.map((p) => postView(p, viewer)) });
});

app.post('/api/posts', requireStaff, (req, res) => {
  const body = str(req.body?.body, 2000);
  const media = Array.isArray(req.body?.media) ? req.body.media.slice(0, 4).map((m) => str(m, 500)).filter(Boolean) : [];
  const buttons = Array.isArray(req.body?.buttons)
    ? req.body.buttons.slice(0, 3).map((b) => ({ label: str(b?.label, 40), url: str(b?.url, 500) })).filter((b) => b.label && b.url)
    : [];
  if (!body && !media.length && !buttons.length) return fail(res, 400, 'empty_post');
  const post = { id: id(), authorId: req.user.id, body, media, buttons, reactions: [], createdAt: now() };
  data().posts.push(post);
  persist();
  res.json({ ok: true, post: postView(post, req.user) });
});

app.delete('/api/posts/:postId', requireDev, (req, res) => {
  const db = data();
  const exists = db.posts.some((p) => p.id === req.params.postId);
  if (!exists) return fail(res, 404, 'post_not_found');
  db.posts = db.posts.filter((p) => p.id !== req.params.postId);
  db.comments = db.comments.filter((c) => c.postId !== req.params.postId);
  persist();
  res.json({ ok: true });
});

app.post('/api/posts/:postId/react', requireAuth, (req, res) => {
  const post = data().posts.find((p) => p.id === req.params.postId);
  if (!post) return fail(res, 404, 'post_not_found');
  const emoji = str(req.body?.emoji, 12);
  if (!emoji) return fail(res, 400, 'missing_emoji');
  post.reactions = post.reactions.filter((r) => r.userId !== req.user.id);
  post.reactions.push({ userId: req.user.id, emoji, at: now() });
  persist();
  res.json({ ok: true, post: postView(post, req.user) });
});

app.delete('/api/posts/:postId/react', requireAuth, (req, res) => {
  const post = data().posts.find((p) => p.id === req.params.postId);
  if (!post) return fail(res, 404, 'post_not_found');
  post.reactions = post.reactions.filter((r) => r.userId !== req.user.id);
  persist();
  res.json({ ok: true, post: postView(post, req.user) });
});

app.post('/api/posts/:postId/comments', requireAuth, (req, res) => {
  const post = data().posts.find((p) => p.id === req.params.postId);
  if (!post) return fail(res, 404, 'post_not_found');
  const body = str(req.body?.body, 500);
  if (!body) return fail(res, 400, 'empty_comment');
  const comment = { id: id(), postId: post.id, userId: req.user.id, body, createdAt: now() };
  data().comments.push(comment);
  persist();
  res.json({ ok: true, post: postView(post, req.user) });
});

app.delete('/api/comments/:commentId', requireAuth, (req, res) => {
  const db = data();
  const comment = db.comments.find((c) => c.id === req.params.commentId);
  if (!comment) return fail(res, 404, 'comment_not_found');
  if (comment.userId !== req.user.id && req.user.role !== 'dev') return fail(res, 403, 'not_allowed');
  db.comments = db.comments.filter((c) => c.id !== comment.id);
  persist();
  res.json({ ok: true });
});

/* ------------------------------ works / delivered ------------------------------ */

function workView(work) {
  return { ...work, author: publicUser(userById(work.authorId)) };
}

app.get('/api/works', (req, res) => {
  const kind = req.query.kind === 'collab' ? 'collab' : 'dev';
  const category = str(req.query.category, 30);
  let list = data().works.filter((w) => w.kind === kind);
  if (category && category !== 'all') list = list.filter((w) => w.category === category);
  res.json({ ok: true, works: list.sort((a, b) => b.createdAt - a.createdAt).map(workView) });
});

app.post('/api/works', requireDev, (req, res) => {
  const kind = req.body?.kind === 'collab' ? 'collab' : 'dev';
  const title = str(req.body?.title, 80);
  if (!title) return fail(res, 400, 'missing_title');
  const collaborators = Array.isArray(req.body?.collaborators)
    ? req.body.collaborators.slice(0, 10).map((c) => ({ name: str(c?.name, 40), url: str(c?.url, 500) })).filter((c) => c.name && c.url)
    : [];
  const work = {
    id: id(),
    kind,
    category: str(req.body?.category, 30) || 'websites',
    title,
    description: str(req.body?.description, 1200),
    image: str(req.body?.image, 500),
    link: str(req.body?.link, 500),
    apk: str(req.body?.apk, 500),
    collaborators,
    authorId: req.user.id,
    createdAt: now()
  };
  data().works.push(work);
  persist();
  res.json({ ok: true, work: workView(work) });
});

app.delete('/api/works/:workId', requireDev, (req, res) => {
  const db = data();
  if (!db.works.some((w) => w.id === req.params.workId)) return fail(res, 404, 'not_found');
  db.works = db.works.filter((w) => w.id !== req.params.workId);
  persist();
  res.json({ ok: true });
});

app.get('/api/delivered', (req, res) => {
  const category = str(req.query.category, 30);
  let list = [...data().delivered];
  if (category && category !== 'all') list = list.filter((d) => d.category === category);
  res.json({ ok: true, items: list.sort((a, b) => b.createdAt - a.createdAt) });
});

app.post('/api/delivered', requireDev, (req, res) => {
  const title = str(req.body?.title, 80);
  if (!title) return fail(res, 400, 'missing_title');
  const item = {
    id: id(),
    category: str(req.body?.category, 30) || 'apps',
    title,
    description: str(req.body?.description, 1200),
    image: str(req.body?.image, 500),
    link: str(req.body?.link, 500),
    apk: str(req.body?.apk, 500),
    client: { name: str(req.body?.client?.name, 40), url: str(req.body?.client?.url, 500) },
    createdAt: now()
  };
  data().delivered.push(item);
  persist();
  res.json({ ok: true, item });
});

app.delete('/api/delivered/:itemId', requireDev, (req, res) => {
  const db = data();
  if (!db.delivered.some((d) => d.id === req.params.itemId)) return fail(res, 404, 'not_found');
  db.delivered = db.delivered.filter((d) => d.id !== req.params.itemId);
  persist();
  res.json({ ok: true });
});

/* ------------------------------ service requests ------------------------------ */

app.post('/api/requests', (req, res) => {
  const viewer = currentUser(req);
  const service = str(req.body?.service, 40);
  const name = str(req.body?.name, 60);
  const description = str(req.body?.description, 2000);
  if (!service || !name || !description) return fail(res, 400, 'missing_fields');
  const request = {
    id: id(),
    service,
    name,
    description,
    userId: viewer?.id || null,
    contact: viewer?.email || '',
    status: 'new',
    createdAt: now()
  };
  data().requests.push(request);
  persist();
  res.json({ ok: true, request });
});

app.get('/api/requests', requireDev, (_req, res) => {
  res.json({ ok: true, requests: [...data().requests].sort((a, b) => b.createdAt - a.createdAt) });
});

app.patch('/api/requests/:requestId', requireDev, (req, res) => {
  const request = data().requests.find((r) => r.id === req.params.requestId);
  if (!request) return fail(res, 404, 'not_found');
  request.status = ['new', 'in_progress', 'done'].includes(req.body?.status) ? req.body.status : request.status;
  persist();
  res.json({ ok: true, request });
});

app.post('/api/contact', (req, res) => {
  const name = str(req.body?.name, 60);
  const email = str(req.body?.email, 120);
  const body = str(req.body?.body, 1500);
  if (!name || !body) return fail(res, 400, 'missing_fields');
  const dev = findUser((u) => u.role === 'dev');
  data().messages.push({
    id: id(),
    toId: dev?.id || '1',
    fromId: null,
    fromName: name,
    fromEmail: EMAIL_RE.test(email) ? email : '',
    body,
    read: false,
    createdAt: now()
  });
  persist();
  res.json({ ok: true });
});

/* ------------------------------ admin ------------------------------ */

app.get('/api/admin/users', requireDev, (_req, res) => {
  const users = [...data().users].sort((a, b) => b.createdAt - a.createdAt);
  res.json({
    ok: true,
    users: users.map((u) => ({
      id: u.id,
      username: u.username,
      name: u.name,
      avatar: u.avatar,
      email: u.email,
      role: u.role,
      banned: Boolean(u.banned),
      tag: u.tag || '',
      devBadge: u.devBadge || 'none',
      createdAt: u.createdAt
    }))
  });
});

app.post('/api/admin/users/:userId/ban', requireDev, (req, res) => {
  const user = userById(req.params.userId);
  if (!user) return fail(res, 404, 'user_not_found');
  if (user.role === 'dev') return fail(res, 400, 'cannot_modify_developer');
  user.banned = Boolean(req.body?.banned);
  if (user.banned) data().sessions = data().sessions.filter((s) => s.userId !== user.id);
  persist();
  res.json({ ok: true, banned: user.banned });
});

app.post('/api/admin/users/:userId/role', requireDev, (req, res) => {
  const user = userById(req.params.userId);
  if (!user) return fail(res, 404, 'user_not_found');
  if (user.role === 'dev') return fail(res, 400, 'cannot_modify_developer');
  const role = req.body?.role === 'admin' ? 'admin' : 'user';
  user.role = role;
  user.tag = role === 'admin' ? str(req.body?.tag, 24) || 'مشرف' : '';
  persist();
  res.json({ ok: true, user: publicUser(user, req.user) });
});

app.delete('/api/admin/users/:userId', requireDev, (req, res) => {
  const db = data();
  const user = userById(req.params.userId);
  if (!user) return fail(res, 404, 'user_not_found');
  if (user.role === 'dev') return fail(res, 400, 'cannot_modify_developer');
  db.users = db.users.filter((u) => u.id !== user.id);
  db.sessions = db.sessions.filter((s) => s.userId !== user.id);
  db.comments = db.comments.filter((c) => c.userId !== user.id);
  db.posts = db.posts.filter((p) => p.authorId !== user.id);
  db.posts.forEach((p) => {
    p.reactions = p.reactions.filter((r) => r.userId !== user.id);
  });
  db.keys = db.keys.filter((k) => k.userId !== user.id);
  persist();
  res.json({ ok: true });
});

app.post('/api/admin/users/:userId/message', requireDev, (req, res) => {
  const user = userById(req.params.userId);
  if (!user) return fail(res, 404, 'user_not_found');
  const body = str(req.body?.body, 1500);
  if (!body) return fail(res, 400, 'empty_message');
  data().messages.push({ id: id(), toId: user.id, fromId: req.user.id, body, read: false, createdAt: now() });
  persist();
  res.json({ ok: true });
});

app.get('/api/admin/messages', requireDev, (_req, res) => {
  res.json({ ok: true, messages: [...data().messages].sort((a, b) => b.createdAt - a.createdAt).slice(0, 100) });
});

app.get('/api/admin/badges', requireDev, (_req, res) => {
  const pending = data().users.filter((u) => u.devBadge === 'pending');
  res.json({ ok: true, requests: pending.map((u) => publicUser(u)) });
});

app.post('/api/admin/badges/:userId', requireDev, (req, res) => {
  const user = userById(req.params.userId);
  if (!user) return fail(res, 404, 'user_not_found');
  const approve = req.body?.action === 'approve';
  user.devBadge = approve ? 'approved' : 'rejected';
  persist();
  res.json({ ok: true, devBadge: user.devBadge });
});

app.get('/api/admin/settings', requireDev, (_req, res) => {
  const settings = data().settings;
  res.json({
    ok: true,
    knowledge: settings.knowledge || '',
    hasGeminiKey: Boolean(settings.geminiKey || process.env.GEMINI_API_KEY),
    geminiKeySource: process.env.GEMINI_API_KEY ? 'env' : settings.geminiKey ? 'settings' : 'none'
  });
});

app.put('/api/admin/settings', requireDev, (req, res) => {
  const settings = data().settings;
  if (req.body?.knowledge !== undefined) settings.knowledge = String(req.body.knowledge).slice(0, 12000);
  if (req.body?.geminiKey !== undefined) {
    const key = String(req.body.geminiKey).trim().slice(0, 200);
    settings.geminiKey = key === '__clear__' ? '' : key;
  }
  persist();
  res.json({ ok: true });
});

/* ------------------------------ assistant ------------------------------ */

app.get('/api/assistant/status', (_req, res) => {
  const settings = data().settings;
  res.json({ ok: true, configured: Boolean(settings.geminiKey || process.env.GEMINI_API_KEY) });
});

app.post('/api/assistant/chat', async (req, res) => {
  const lang = req.body?.lang === 'en' ? 'en' : 'ar';
  const result = await askAssistant({ messages: req.body?.messages, lang });
  if (!result.ok) return fail(res, result.status, result.error);
  res.json({ ok: true, reply: result.text, model: result.model });
});

/* ------------------------------ developer API keys / SSO ------------------------------ */

function keyView(key) {
  return { id: key.id, name: key.name, key: key.key, createdAt: key.createdAt, lastUsedAt: key.lastUsedAt || null };
}

app.get('/api/keys', requireAuth, (req, res) => {
  if (!isDevBadge(req.user)) return fail(res, 403, 'developer_only');
  const keys = data().keys.filter((k) => k.userId === req.user.id);
  res.json({ ok: true, keys: keys.map(keyView) });
});

app.post('/api/keys', requireAuth, (req, res) => {
  if (!isDevBadge(req.user)) return fail(res, 403, 'developer_only');
  const name = str(req.body?.name, 40) || 'Zenon App';
  const key = `zenon90_live_${crypto.randomBytes(18).toString('hex')}`;
  const record = { id: id(), userId: req.user.id, name, key, createdAt: now() };
  data().keys.push(record);
  persist();
  res.json({ ok: true, key: keyView(record) });
});

app.delete('/api/keys/:keyId', requireAuth, (req, res) => {
  const db = data();
  const record = db.keys.find((k) => k.id === req.params.keyId);
  if (!record) return fail(res, 404, 'not_found');
  if (record.userId !== req.user.id && req.user.role !== 'dev') return fail(res, 403, 'not_allowed');
  db.keys = db.keys.filter((k) => k.id !== record.id);
  persist();
  res.json({ ok: true });
});

app.get('/api/sso/app', (req, res) => {
  const appKey = str(req.query.app_key, 120);
  const record = data().keys.find((k) => k.key === appKey);
  if (!record) return fail(res, 404, 'invalid_app_key');
  const owner = userById(record.userId);
  record.lastUsedAt = now();
  persist();
  res.json({ ok: true, app: { name: record.name, owner: owner ? publicUser(owner) : null } });
});

app.get('/api/sso/accounts', (req, res) => {
  const appKey = str(req.query.app_key, 120);
  if (!data().keys.some((k) => k.key === appKey)) return fail(res, 404, 'invalid_app_key');
  const user = currentUser(req);
  res.json({ ok: true, accounts: user ? [publicUser(user)] : [] });
});

app.post('/api/sso/approve', (req, res) => {
  const appKey = str(req.body?.app_key, 120);
  const record = data().keys.find((k) => k.key === appKey);
  if (!record) return fail(res, 404, 'invalid_app_key');
  const user = currentUser(req);
  if (!user) return fail(res, 401, 'auth_required');
  const code = crypto.randomBytes(20).toString('hex');
  data().otps.push({
    id: id(),
    email: `sso:${code}`,
    code,
    purpose: 'sso',
    userId: user.id,
    appKey,
    attempts: 0,
    expiresAt: now() + 5 * 60 * 1000
  });
  persist();
  res.json({ ok: true, code, user: publicUser(user) });
});

app.post('/api/sso/token', (req, res) => {
  const appKey = str(req.body?.app_key, 120);
  const code = str(req.body?.code, 80);
  const db = data();
  const record = db.otps.find((o) => o.purpose === 'sso' && o.code === code && o.appKey === appKey);
  if (!record) return fail(res, 400, 'invalid_code');
  if (record.expiresAt < now()) return fail(res, 400, 'code_expired');
  const user = userById(record.userId);
  db.otps = db.otps.filter((o) => o !== record);
  persist();
  if (!user) return fail(res, 400, 'user_not_found');
  res.json({
    ok: true,
    profile: {
      id: user.id,
      username: user.username,
      name: user.name,
      avatar: user.avatar,
      bio: user.bio,
      tag: user.tag,
      url: `/u/${user.username}`
    }
  });
});

/* ------------------------------ app download ------------------------------ */

const APK_LOCAL = path.join(process.cwd(), 'public', 'downloads', 'zenon.apk');
const APK_REMOTE =
  process.env.APK_URL ||
  `https://github.com/${process.env.GITHUB_REPOSITORY || 'zenon90/678'}/releases/latest/download/zenon.apk`;

app.get('/api/app/info', (_req, res) => {
  res.json({
    ok: true,
    version: process.env.APP_VERSION || '1.0.0',
    local: fs.existsSync(APK_LOCAL),
    url: fs.existsSync(APK_LOCAL) ? '/downloads/zenon.apk' : APK_REMOTE
  });
});

app.get('/api/app/download', (_req, res) => {
  if (fs.existsSync(APK_LOCAL)) return res.download(APK_LOCAL, 'zenon.apk');
  res.redirect(302, APK_REMOTE);
});

/* ------------------------------ static site ------------------------------ */

const DIST = path.join(process.cwd(), 'dist');
const INDEX = path.join(DIST, 'index.html');
if (fs.existsSync(DIST)) app.use(express.static(DIST, { index: false, maxAge: '1h' }));

app.use((req, res, next) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') return next();
  if (req.path.startsWith('/api/') || req.path.startsWith('/media/')) return next();
  if (!fs.existsSync(INDEX)) return res.status(503).send('Site is building. Run: npm run build');
  res.sendFile(INDEX);
});

app.use((err, _req, res, _next) => {
  console.error('[server] error:', err.message);
  if (res.headersSent) return;
  res.status(500).json({ ok: false, error: 'server_error' });
});

app.listen(PORT, '0.0.0.0', () => {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  console.log(`Zenon running on http://0.0.0.0:${PORT}`);
  console.log(`Developer account: ${DEV_EMAIL}`);
});
