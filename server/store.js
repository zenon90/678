import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const ROOT = process.cwd();
export const DATA_DIR = process.env.DATA_DIR || path.join(ROOT, 'data');
export const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
const DB_FILE = path.join(DATA_DIR, 'zenon.json');

export const DEV_EMAIL = 'zenon.90x@gmail.com';
const DEV_PASSWORD = 'zenfar1357924682058';

export const SOCIAL = {
  whatsapp: 'https://wa.me/201117092028',
  telegram: 'https://t.me/201117092028',
  email: 'zenon.90x@gmail.com',
  facebook: 'https://www.facebook.com/share/1Lvm3GtkkZ/',
  instagram: 'https://www.instagram.com/zenon_v90?hvrq=NGg5OG9hYXIwNWJ3'
};

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password, stored) {
  if (!stored || !stored.includes(':')) return false;
  const [salt, hash] = stored.split(':');
  const candidate = crypto.scryptSync(String(password), salt, 64).toString('hex');
  const a = Buffer.from(hash, 'hex');
  const b = Buffer.from(candidate, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function fresh() {
  return {
    seq: 1,
    users: [],
    sessions: [],
    otps: [],
    posts: [],
    comments: [],
    works: [],
    delivered: [],
    requests: [],
    keys: [],
    messages: [],
    settings: { knowledge: '', geminiKey: '', heroTitle: '', heroSubtitle: '' }
  };
}

function seed(db) {
  const now = Date.now();
  const dev = {
    id: '1',
    email: DEV_EMAIL,
    username: 'zenon90',
    name: 'Zenon',
    bio: 'مطوّر برامج — مواقع، تطبيقات، وبوتات.',
    avatar: '',
    passwordHash: hashPassword(DEV_PASSWORD),
    provider: 'email',
    role: 'dev',
    banned: false,
    tag: 'المطور',
    devBadge: 'approved',
    createdAt: now
  };
  db.users.push(dev);
  db.seq = 2;
  db.posts.push({
    id: '1',
    authorId: dev.id,
    body: 'أهلاً بك في قناة تحديثات Zenon. هنا تُنشر كل التحديثات والأعمال الجديدة أولاً بأول.',
    media: [],
    buttons: [],
    reactions: [],
    createdAt: now
  });
  db.works.push({
    id: '1',
    kind: 'dev',
    category: 'websites',
    title: 'Zenon Hub',
    description: 'الموقع الشخصي لإدارة الأعمال واستقبال طلبات العملاء.',
    image: '',
    link: 'https://zenon90.github.io/profile/',
    apk: '',
    collaborators: [],
    createdAt: now
  });
  db.seq = 3;
  return db;
}

let db;
try {
  db = { ...fresh(), ...JSON.parse(fs.readFileSync(DB_FILE, 'utf8')) };
} catch {
  db = seed(fresh());
  persist();
}

export function data() {
  return db;
}

export function persist() {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const tmp = `${DB_FILE}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(db));
    fs.renameSync(tmp, DB_FILE);
  } catch (err) {
    console.error('[store] persist failed:', err.message);
  }
}

export function id() {
  return String(db.seq++);
}

export function now() {
  return Date.now();
}

export function publicUser(user, viewer) {
  if (!user) return null;
  const isDev = viewer?.role === 'dev';
  return {
    id: user.id,
    username: user.username,
    name: user.name,
    bio: user.bio || '',
    avatar: user.avatar || '',
    tag: user.tag || '',
    role: user.role,
    banned: Boolean(user.banned),
    devBadge: user.devBadge || 'none',
    createdAt: user.createdAt,
    email: isDev || viewer?.id === user.id ? user.email : undefined
  };
}

export function findUser(predicate) {
  return db.users.find(predicate);
}

export function userById(userId) {
  return db.users.find((u) => u.id === userId);
}

export function userByUsername(username) {
  const needle = String(username || '').toLowerCase();
  return db.users.find((u) => u.username.toLowerCase() === needle);
}

export function newSession(userId) {
  const token = crypto.randomBytes(32).toString('hex');
  db.sessions.push({ token, userId, createdAt: now() });
  persist();
  return token;
}

export function dropSession(token) {
  db.sessions = db.sessions.filter((s) => s.token !== token);
  persist();
}

export function userByToken(token) {
  if (!token) return null;
  const session = db.sessions.find((s) => s.token === token);
  if (!session) return null;
  return userById(session.userId) || null;
}

export function slugUsername(input) {
  return String(input || '')
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 15);
}
