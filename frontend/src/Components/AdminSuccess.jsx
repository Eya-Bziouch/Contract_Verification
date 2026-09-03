import { useLanguage } from './LanguageContext';
import './AdminSuccess.css';

export default function AdminSuccess() {
  const { t } = useLanguage();
  return (
    <div className="admin-success-container">
      <div className="admin-success-card animate-scale-in">
        <h1 className="admin-success-message">{t("adminSuccess.welcomeTitle")}</h1>
      </div>
    </div>
  );
}
