import { Link } from 'react-router-dom';
import { useI18n } from '../lib/i18n.jsx';
import { PATHS } from '../routes.js';
import { ArrowStart } from '../components/icons.jsx';

export default function NotFound() {
  const { t } = useI18n();
  return (
    <div className="container narrow" style={{ textAlign: 'center', paddingTop: 40 }}>
      <h1 className="hero-title">404</h1>
      <p className="muted">{t('هذه الصفحة غير موجودة.', 'This page does not exist.')}</p>
      <Link to={PATHS.home} className="btn btn-primary">
        {t('العودة للرئيسية', 'Back home')} <ArrowStart size={15} />
      </Link>
    </div>
  );
}
