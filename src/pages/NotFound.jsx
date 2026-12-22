import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { useLanguage } from '../LanguageContext';

export default function NotFound() {
  const { t, language } = useLanguage();
  return (
    <div className="bg-[var(--ag-bg)] text-[var(--ag-ink)] pt-28 pb-24 min-h-screen flex items-center transition-colors duration-500">
      <Helmet htmlAttributes={{ lang: language }}>
        <title>{`${t('notfound_title')} — AutoRaten`}</title>
        <meta name="robots" content="noindex, follow" />
      </Helmet>
      <div className="max-w-2xl mx-auto px-6 md:px-10 text-center">
        <p className="text-[11px] uppercase tracking-[0.24em] text-[var(--ag-accent)] font-medium mb-4">404</p>
        <h1 className="font-editorial text-5xl md:text-6xl font-normal leading-[1.05] mb-6">{t('notfound_title')}</h1>
        <p className="text-[15px] leading-relaxed text-[var(--ag-muted)] mb-10">{t('notfound_text')}</p>
        <Link
          to="/"
          className="inline-block bg-[var(--ag-btn-bg)] text-[var(--ag-btn-ink)] px-8 py-3.5 text-[11px] uppercase tracking-[0.2em]"
        >
          {t('notfound_back')}
        </Link>
      </div>
    </div>
  );
}
