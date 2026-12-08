import { Link } from 'react-router-dom';
import { useAuth } from '../lib/auth.jsx';
import { useI18n } from '../lib/i18n.jsx';
import { PATHS } from '../routes.js';
import { HeroPhoto } from '../components/ui.jsx';
import { ArrowStart, Bell, Check, Layers, Megaphone, Shield, Sparkles, Users } from '../components/icons.jsx';

const CARDS = [
  {
    to: PATHS.updates,
    Icon: Megaphone,
    title: ['قناة التحديثات', 'Updates channel'],
    desc: ['كل جديد أولاً بأول: منشورات، وسائط، أزرار وتعليقات.', 'Everything new: posts, media, buttons and comments.']
  },
  {
    to: PATHS.works,
    Icon: Layers,
    title: ['أعمال المطور', 'Developer works'],
    desc: ['مواقع، تطبيقات، وبوتات واتساب وتليجرام وديسكورد.', 'Websites, apps and WhatsApp, Telegram, Discord bots.']
  },
  {
    to: PATHS.collab,
    Icon: Users,
    title: ['أعمال التعاون', 'Collaborations'],
    desc: ['مشاريع مشتركة مع مطورين آخرين وروابطهم.', 'Joint projects with other developers and their links.']
  },
  {
    to: PATHS.services,
    Icon: Sparkles,
    title: ['الخدمات', 'Services'],
    desc: ['اطلب تطبيقاً أو موقعاً أو بوتاً بضغطة واحدة.', 'Order an app, website or bot in one click.']
  },
  {
    to: PATHS.delivered,
    Icon: Check,
    title: ['خدمات تم تقديمها', 'Delivered services'],
    desc: ['أعمال سُلّمت لعملاء حقيقيين مع روابطهم.', 'Projects delivered to real clients with their links.']
  },
  {
    to: PATHS.contact,
    Icon: Bell,
    title: ['تواصل مع المطور مباشرة', 'Contact the developer'],
    desc: ['واتساب، تليجرام، بريد، فيسبوك وإنستجرام.', 'WhatsApp, Telegram, email, Facebook and Instagram.']
  }
];

export default function Home() {
  const { t } = useI18n();
  const { user, staff } = useAuth();

  return (
    <div className="container">
      <section className="hero card">
        <div className="hero-media">
          <HeroPhoto />
        </div>
        <div className="hero-copy">
          <span className="pill">Software Developer</span>
          <h1 className="hero-title">Zenon</h1>
          <p className="lead">
            {t(
              'مطوّر برامج متخصص في بناء المواقع والتطبيقات والبوتات. هنا تجد أعمالي وخدماتي وكل التحديثات، ويمكنك طلب مشروعك مباشرة.',
              'Software developer building websites, mobile apps and bots. Explore my work, services and updates, and order your project directly.'
            )}
          </p>
          <div className="row wrap" style={{ gap: 10 }}>
            <Link to={PATHS.services} className="btn btn-primary">
              {t('اطلب خدمة الآن', 'Order a service')} <ArrowStart size={15} />
            </Link>
            <Link to={PATHS.works} className="btn btn-ghost">
              {t('استعرض الأعمال', 'Browse works')}
            </Link>
          </div>
        </div>
      </section>

      <div className="section-head">
        <h2>{t('القائمة الرئيسية', 'Main menu')}</h2>
        <span className="small muted">
          {user ? `${t('مرحباً', 'Welcome')} ${user.name}` : t('ست بطاقات لكل ما تحتاجه', 'Six cards for everything you need')}
        </span>
      </div>

      <div className="grid cards-grid">
        {CARDS.map(({ to, Icon, title, desc }) => (
          <Link key={to} to={to} className="card menu-card">
            <span className="card-ico">
              <Icon />
            </span>
            <h3>{t(title[0], title[1])}</h3>
            <p className="muted small">{t(desc[0], desc[1])}</p>
            <span className="card-go">
              <ArrowStart size={16} />
            </span>
          </Link>
        ))}

        {staff ? (
          <Link to={PATHS.admin} className="card menu-card admin-card">
            <span className="card-ico">
              <Shield />
            </span>
            <h3>{t('لوحة التحكم', 'Control panel')}</h3>
            <p className="muted small">
              {t('إدارة المستخدمين والطلبات ووسوم المشرفين.', 'Manage users, requests and moderator tags.')}
            </p>
            <span className="card-go">
              <ArrowStart size={16} />
            </span>
          </Link>
        ) : null}
      </div>
    </div>
  );
}
