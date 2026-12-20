import { Helmet } from 'react-helmet-async';
import { useLanguage, SUPPORTED_LANGUAGES } from '../LanguageContext';

const OG_LOCALES = { de: 'de_DE', en: 'en_GB', fr: 'fr_FR', tr: 'tr_TR' };

/**
 * Canonical + hreflang bağlantıları.
 * Site tek URL üzerinde istemci tarafında dil değiştirir; arama motorlarının her
 * dili ayrı indeksleyebilmesi için ?lang=xx sürümleri alternatif olarak bildirilir.
 */
export default function SeoAlternates({ path = '/' }) {
  const { language } = useLanguage();
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const base = `${origin}${path}`;

  return (
    <Helmet>
      <link rel="canonical" href={`${base}?lang=${language}`} />
      {SUPPORTED_LANGUAGES.map((lang) => (
        <link key={lang} rel="alternate" hrefLang={lang} href={`${base}?lang=${lang}`} />
      ))}
      <link rel="alternate" hrefLang="x-default" href={base} />
      <meta property="og:url" content={`${base}?lang=${language}`} />
      <meta property="og:locale" content={OG_LOCALES[language] || 'de_DE'} />
      <meta property="og:site_name" content="AutoRaten" />
    </Helmet>
  );
}
