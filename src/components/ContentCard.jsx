import { Link } from 'react-router-dom';
import { useLanguage } from '../LanguageContext';
import { useAtelier } from '../AtelierContext';
import Icon from './Icon';

export default function ContentCard({ content }) {
  const { language, t, formatPrice } = useLanguage();
  const { playNavigate } = useAtelier();
  const imageUrl =
    content.image_url ||
    (content.images && content.images.length > 0
      ? content.images[0]
      : '/placeholder-car.svg');
  const itemUrl = `/icerik/${content.slug || content.id}`;

  const formatNumber = (num) => {
    if (num === null || num === undefined) return '';
    const parsed = parseFloat(num);
    if (isNaN(parsed)) return num;
    const localeMap = { tr: 'tr-TR', en: 'en-IE', de: 'de-DE', fr: 'fr-FR' };
    return parsed.toLocaleString(localeMap[language] || 'de-DE');
  };

  const metaParts = [
    content.year,
    content.mileage ? `${formatNumber(content.mileage)} km` : null,
    content.category,
  ].filter(Boolean);

  return (
    <Link
      to={itemUrl}
      onClick={() => playNavigate()}
      className="block group cursor-pointer"
      data-cursor={t('cursor_inspect')}
    >
      <article className="bg-transparent transition-colors">
        <div className="atelier-artwork-frame aspect-[16/10] bg-[var(--ag-bg-elevated)] relative overflow-hidden">
          <img
            alt={content.title}
            src={imageUrl}
            loading="lazy"
            className="atelier-artwork-img w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.035]"
          />
          {!content.status && (
            <div className="absolute top-4 left-4 bg-[#111110]/85 text-[#F7F5F0] px-3 py-1 text-[10px] uppercase tracking-[0.2em]">
              {t('card_sold')}
            </div>
          )}
        </div>

        <div className="pt-5 pb-2">
          <div className="flex items-baseline justify-between gap-4">
            <h3 className="font-editorial text-[28px] md:text-[32px] font-medium text-[var(--ag-ink)] leading-tight tracking-[-0.01em] group-hover:text-[var(--ag-accent)] transition-colors line-clamp-1">
              {content.title}
            </h3>
            {content.price && (
              <span className="text-sm md:text-base font-medium text-[var(--ag-ink)] tabular-nums whitespace-nowrap">
                {formatPrice(content.price)}
              </span>
            )}
          </div>

          <p className="text-xs tracking-[0.06em] text-[var(--ag-muted)] mt-1.5 truncate">
            {metaParts.join('  ·  ')}
          </p>

          <div className="mt-5 pt-4 border-t border-[var(--ag-border)] flex items-center justify-between gap-4">
            <div className="flex items-baseline gap-2">
              {content.monthly_rate ? (
                <>
                  <span className="text-[11px] uppercase tracking-[0.14em] text-[var(--ag-muted)]">
                    {t('card_rate')}
                  </span>
                  <span className="text-sm font-medium text-[var(--ag-ink)] tabular-nums">
                    {formatPrice(content.monthly_rate)}
                    {content.term_months ? ` / ${content.term_months} ${t('card_months')}` : ''}
                  </span>
                </>
              ) : (
                <span className="text-[11px] uppercase tracking-[0.14em] text-[var(--ag-muted)]">
                  {t('card_ask')}
                </span>
              )}
            </div>

            <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] text-[var(--ag-ink)] group-hover:text-[var(--ag-accent)] transition-colors">
              <span>{t('card_configure')}</span>
              <Icon name="arrow_forward" className="text-[15px] transition-transform duration-300 group-hover:translate-x-1" />
            </span>
          </div>
        </div>
      </article>
    </Link>
  );
}
