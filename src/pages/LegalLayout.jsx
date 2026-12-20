import { Helmet } from 'react-helmet-async';
import { useLanguage } from '../LanguageContext';
import SeoAlternates from '../components/SeoAlternates';
import { missingCompanyFields } from '../legal/companyInfo';

/** Doldurulmamış şirket bilgisi: yayından önce fark edilsin diye kırmızı gösterilir */
export function Fill({ value, label }) {
  if (value) return <>{value}</>;
  return (
    <span className="inline-block px-1.5 py-0.5 text-[11px] font-mono bg-[#B4533C]/12 text-[#B4533C] border border-[#B4533C]/40">
      BITTE AUSFÜLLEN: {label}
    </span>
  );
}

export function LegalSection({ title, children }) {
  return (
    <section className="py-8 border-b border-[var(--ag-border)] last:border-b-0">
      <h2 className="font-editorial text-2xl md:text-[28px] text-[var(--ag-ink)] mb-4">{title}</h2>
      <div className="space-y-3 text-[15px] leading-relaxed text-[var(--ag-muted)]">{children}</div>
    </section>
  );
}

export default function LegalLayout({ title, path, lastUpdated, children }) {
  const { t, language, locale } = useLanguage();
  const missing = missingCompanyFields();

  return (
    <div className="bg-[var(--ag-bg)] text-[var(--ag-ink)] pt-28 pb-24 min-h-screen transition-colors duration-500">
      <Helmet htmlAttributes={{ lang: language }}>
        <title>{`${title} — AutoRaten`}</title>
        <meta name="robots" content="index, follow" />
      </Helmet>
      <SeoAlternates path={path} />

      <article className="max-w-3xl mx-auto px-6 md:px-10">
        <p className="text-[11px] uppercase tracking-[0.24em] text-[var(--ag-accent)] font-medium mb-4">
          {t('footer_legal')}
        </p>
        <h1 className="font-editorial text-5xl md:text-6xl font-normal leading-[1.05] mb-4">{title}</h1>

        {language !== 'de' && t('legal_binding_note') && (
          <p className="text-xs uppercase tracking-[0.14em] text-[var(--ag-muted)]">{t('legal_binding_note')}</p>
        )}
        {lastUpdated && (
          <p className="text-xs text-[var(--ag-muted)] mt-2">
            {t('legal_last_updated')}: {new Date(lastUpdated).toLocaleDateString(locale)}
          </p>
        )}

        {missing.length > 0 && (
          <div role="note" className="mt-8 p-4 border border-[#B4533C]/40 bg-[#B4533C]/8 text-sm text-[#B4533C]">
            {t('legal_missing_warning')}
          </div>
        )}

        <div className="mt-6">{children}</div>
      </article>
    </div>
  );
}
