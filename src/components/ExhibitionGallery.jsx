import { useEffect, useRef, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../LanguageContext';
import { useAtelier } from '../AtelierContext';
import EngineSoundButton from './EngineSoundButton';

export default function ExhibitionGallery({ items }) {
  const { language, t } = useLanguage();
  const { playDetent } = useAtelier();
  const playDetentRef = useRef(playDetent);
  const runwayRef = useRef(null);
  const trackRef = useRef(null);
  const photoRefs = useRef([]);
  const rafRef = useRef(null);
  const currentProgressRef = useRef(0);
  const targetProgressRef = useRef(0);
  const maxTranslateRef = useRef(0);
  const prevActiveRef = useRef(0);

  const [activeIndex, setActiveIndex] = useState(0);
  const [progressPct, setProgressPct] = useState(0);

  const count = items.length;

  useEffect(() => {
    playDetentRef.current = playDetent;
  }, [playDetent]);

  const formatNumber = useCallback(
    (num) => {
      if (num === null || num === undefined) return '';
      const parsed = parseFloat(num);
      if (isNaN(parsed)) return num;
      const localeMap = { tr: 'tr-TR', en: 'en-US', de: 'de-DE' };
      return parsed.toLocaleString(localeMap[language] || 'tr-TR');
    },
    [language]
  );

  const padNum = (n) => String(n).padStart(2, '0');

  const measureTrack = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    maxTranslateRef.current = Math.max(0, track.scrollWidth - window.innerWidth);
  }, []);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    measureTrack();
    const measureTimer = setTimeout(measureTrack, 150);

    const computeTargetProgress = () => {
      const runway = runwayRef.current;
      if (!runway || count <= 1) {
        targetProgressRef.current = 0;
        return;
      }
      const rect = runway.getBoundingClientRect();
      const scrollable = Math.max(1, rect.height - window.innerHeight);
      const raw = -rect.top / scrollable;
      targetProgressRef.current = Math.min(1, Math.max(0, raw));
    };

    const tick = () => {
      const track = trackRef.current;
      if (track && window.innerWidth >= 768) {
        const target = targetProgressRef.current;
        if (prefersReduced) {
          currentProgressRef.current = target;
        } else {
          currentProgressRef.current += (target - currentProgressRef.current) * 0.12;
          if (Math.abs(target - currentProgressRef.current) < 0.0002) {
            currentProgressRef.current = target;
          }
        }

        const p = currentProgressRef.current;
        const x = -(p * maxTranslateRef.current);
        track.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0)`;

        if (!prefersReduced && count > 1) {
          const floatIdx = p * (count - 1);
          for (let i = 0; i < count; i++) {
            const imgEl = photoRefs.current[i];
            if (!imgEl) continue;
            const delta = Math.max(-1.5, Math.min(1.5, i - floatIdx));
            const shift = delta * -28;
            imgEl.style.transform = `translate3d(${shift.toFixed(1)}px, 0, 0) scale(1.08)`;
          }
        }

        const nextIdx = count > 1 ? Math.round(p * (count - 1)) : 0;
        if (prevActiveRef.current !== nextIdx) {
          prevActiveRef.current = nextIdx;
          playDetentRef.current(count > 1 ? nextIdx / (count - 1) : 0.5);
        }
        setActiveIndex((prev) => (prev !== nextIdx ? nextIdx : prev));
        setProgressPct(Math.round(p * 100));
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    const onScroll = () => computeTargetProgress();
    const onResize = () => {
      measureTrack();
      computeTargetProgress();
    };

    computeTargetProgress();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      clearTimeout(measureTimer);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [count, measureTrack]);

  const jumpToExhibit = (idx) => {
    const runway = runwayRef.current;
    if (!runway || count <= 1) return;
    const clampedIdx = Math.max(0, Math.min(count - 1, idx));
    playDetent(count > 1 ? clampedIdx / (count - 1) : 0.5);
    const rect = runway.getBoundingClientRect();
    const runwayTop = window.scrollY + rect.top;
    const scrollable = Math.max(1, rect.height - window.innerHeight);
    const ratio = clampedIdx / (count - 1);
    window.scrollTo({
      top: runwayTop + ratio * scrollable,
      behavior: 'smooth',
    });
  };

  const runwayHeightStyle =
    count > 1 ? { height: `calc(100vh + ${(count - 1) * 65}vh)` } : { minHeight: '82vh' };

  return (
    <div className="w-screen ml-[calc(-50vw+50%)] bg-[var(--ag-bg)] transition-colors duration-500">
      {/* ================= DESKTOP HORIZONTAL EXHIBITION HALL ================= */}
      <div ref={runwayRef} style={runwayHeightStyle} className="hidden md:block relative">
        <div className="sticky top-0 h-screen w-full overflow-hidden flex flex-col justify-between pt-24 pb-7">
          {/* Top Subtle Exhibition Status Line */}
          <div className="max-w-7xl w-full mx-auto px-10 flex items-center justify-between text-[10px] uppercase tracking-[0.24em] text-[var(--ag-muted)] shrink-0">
            <span className="flex items-center gap-3">
              <span className="w-6 h-[1px] bg-[var(--ag-accent)]" />
              <span className="text-[var(--ag-accent)] font-medium">
                {t('exhibit_no')} {padNum(activeIndex + 1)} / {padNum(count)}
              </span>
              <span className="opacity-30">·</span>
              <span className="text-[var(--ag-ink)] font-medium truncate max-w-[280px]">
                {items[activeIndex]?.title || ''}
              </span>
            </span>
            <span>{t('exhibition_walk_hint')}</span>
          </div>

          {/* Horizontal Sculptural Track */}
          <div className="flex-1 flex items-center overflow-hidden">
            <div
              ref={trackRef}
              className="flex items-center gap-16 lg:gap-24 will-change-transform"
              style={{
                paddingInline: 'max(3rem, calc((100vw - min(72vw, 900px)) / 2))',
              }}
            >
              {items.map((item, idx) => {
                const imageUrl =
                  item.image_url ||
                  (item.images && item.images.length > 0 ? item.images[0] : '');
                const itemUrl = `/icerik/${item.slug || item.id}`;
                const metaParts = [
                  item.year,
                  item.mileage ? `${formatNumber(item.mileage)} km` : null,
                  item.category,
                ].filter(Boolean);

                return (
                  <article
                    key={item.id}
                    className="w-[72vw] max-w-[900px] shrink-0 group"
                  >
                    {/* Exhibit Number + Quick Engine Acoustic Preview */}
                    <div className="flex items-center justify-between mb-3 text-[11px] uppercase tracking-[0.22em]">
                      <div className="flex items-center gap-4">
                        <span className="text-[var(--ag-accent)] font-medium tabular-nums">
                          {t('exhibit_no')} {padNum(idx + 1)}
                        </span>
                        <span className="text-[var(--ag-muted)]">{item.category || ''}</span>
                      </div>
                      <EngineSoundButton title={item.title} category={item.category} compact />
                    </div>

                    <Link
                      to={itemUrl}
                      className="block focus:outline-none"
                      data-cursor={t('cursor_inspect')}
                    >
                      {/* Architectural Framed Photograph */}
                      <div className="atelier-artwork-frame aspect-[16/9] max-h-[50vh] w-full bg-[var(--ag-bg-elevated)] overflow-hidden relative">
                        <img
                          ref={(el) => {
                            photoRefs.current[idx] = el;
                          }}
                          src={imageUrl}
                          alt={item.title}
                          loading={idx < 3 ? 'eager' : 'lazy'}
                          className="atelier-artwork-img w-full h-full object-cover will-change-transform"
                          style={{ transform: 'scale(1.08)' }}
                        />
                        {!item.status && (
                          <div className="absolute top-5 left-5 bg-[#111110]/85 text-[#F7F5F0] px-3 py-1 text-[10px] uppercase tracking-[0.2em]">
                            {t('card_sold')}
                          </div>
                        )}
                      </div>

                      {/* Museum Wall Plaque */}
                      <div className="pt-5 grid grid-cols-12 gap-6 items-end border-b border-[var(--ag-border)] pb-5">
                        <div className="col-span-7">
                          <h2 className="font-editorial text-3xl lg:text-[42px] font-normal text-[var(--ag-ink)] leading-[1.06] tracking-[-0.015em] group-hover:text-[var(--ag-accent)] transition-colors truncate">
                            {item.title}
                          </h2>
                          <p className="text-[11px] uppercase tracking-[0.14em] text-[var(--ag-muted)] mt-2 truncate">
                            {metaParts.join('  ·  ')}
                          </p>
                          {item.summary && (
                            <p className="text-xs text-[var(--ag-muted)] mt-2 line-clamp-1 max-w-xl">
                              {item.summary}
                            </p>
                          )}
                        </div>

                        <div className="col-span-5 text-right space-y-1.5">
                          {item.price && (
                            <p className="font-editorial text-2xl lg:text-3xl text-[var(--ag-ink)] tabular-nums leading-none">
                              €{formatNumber(item.price)}
                            </p>
                          )}
                          <div className="flex items-center justify-end gap-4 pt-1">
                            {item.monthly_rate && (
                              <span className="text-[11px] tracking-[0.06em] text-[var(--ag-muted)] tabular-nums">
                                €{formatNumber(item.monthly_rate)}
                                {item.term_months ? ` / ${item.term_months} ${t('card_months')}` : ''}
                              </span>
                            )}
                            <span className="inline-flex items-center gap-1 text-[11px] uppercase tracking-[0.18em] text-[var(--ag-ink)] group-hover:text-[var(--ag-accent)] transition-colors">
                              <span>{t('card_configure')}</span>
                              <span className="material-symbols-outlined text-[15px] transition-transform duration-300 group-hover:translate-x-1">
                                arrow_forward
                              </span>
                            </span>
                          </div>
                        </div>
                      </div>
                    </Link>
                  </article>
                );
              })}
            </div>
          </div>

          {/* Bottom Exhibition Floor Ruler */}
          {count > 1 && (
            <div className="max-w-7xl w-full mx-auto px-10 shrink-0">
              <div className="flex items-center justify-between gap-6">
                <div className="flex items-center gap-1 sm:gap-2 overflow-x-auto scrollbar-hide">
                  {items.map((item, idx) => {
                    const isActive = idx === activeIndex;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => jumpToExhibit(idx)}
                        title={item.title}
                        className={`px-2 py-1 text-[11px] tabular-nums tracking-[0.12em] transition-all border-b ${
                          isActive
                            ? 'text-[var(--ag-ink)] border-[var(--ag-ink)] font-semibold'
                            : 'text-[var(--ag-muted)]/70 border-transparent hover:text-[var(--ag-ink)]'
                        }`}
                      >
                        {padNum(idx + 1)}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <div className="w-28 lg:w-44 h-[1px] bg-[var(--ag-border-strong)] relative overflow-hidden">
                    <div
                      className="absolute inset-y-0 left-0 bg-[var(--ag-ink)] transition-all duration-150"
                      style={{ width: `${Math.max(6, progressPct)}%` }}
                    />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => jumpToExhibit(activeIndex - 1)}
                      disabled={activeIndex === 0}
                      aria-label="Previous"
                      className="w-8 h-8 border border-[var(--ag-border-strong)] flex items-center justify-center text-[var(--ag-ink)] hover:border-[var(--ag-ink)] hover:bg-[var(--ag-surface)] transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                      <span className="material-symbols-outlined text-[16px]">west</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => jumpToExhibit(activeIndex + 1)}
                      disabled={activeIndex >= count - 1}
                      aria-label="Next"
                      className="w-8 h-8 border border-[var(--ag-border-strong)] flex items-center justify-center text-[var(--ag-ink)] hover:border-[var(--ag-ink)] hover:bg-[var(--ag-surface)] transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                      <span className="material-symbols-outlined text-[16px]">east</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ================= MOBILE TOUCH SNAP EXHIBITION ================= */}
      <div className="md:hidden pb-6">
        <div className="px-6 mb-4 flex items-center justify-between text-[10px] uppercase tracking-[0.2em] text-[var(--ag-muted)]">
          <span className="text-[var(--ag-accent)] font-medium">
            {t('exhibit_no')} 01 — {padNum(count)}
          </span>
          <span>{t('exhibition_swipe_hint')}</span>
        </div>

        <div className="flex gap-5 overflow-x-auto snap-x snap-mandatory px-6 pb-4 scrollbar-hide">
          {items.map((item, idx) => {
            const imageUrl =
              item.image_url ||
              (item.images && item.images.length > 0 ? item.images[0] : '');
            const itemUrl = `/icerik/${item.slug || item.id}`;
            const metaParts = [
              item.year,
              item.mileage ? `${formatNumber(item.mileage)} km` : null,
              item.category,
            ].filter(Boolean);

            return (
              <article key={item.id} className="w-[86vw] shrink-0 snap-center group">
                <div className="flex items-center justify-between mb-2 text-[10px] uppercase tracking-[0.2em]">
                  <span className="text-[var(--ag-accent)] font-medium tabular-nums">
                    {t('exhibit_no')} {padNum(idx + 1)} / {padNum(count)}
                  </span>
                  <EngineSoundButton title={item.title} category={item.category} compact />
                </div>
                <Link to={itemUrl} className="block">
                  <div className="atelier-artwork-frame aspect-[16/10] bg-[var(--ag-bg-elevated)] overflow-hidden relative">
                    <img
                      src={imageUrl}
                      alt={item.title}
                      loading={idx < 2 ? 'eager' : 'lazy'}
                      className="atelier-artwork-img w-full h-full object-cover"
                    />
                  </div>
                  <div className="pt-4 pb-3 border-b border-[var(--ag-border)]">
                    <div className="flex items-baseline justify-between gap-3">
                      <h2 className="font-editorial text-2xl text-[var(--ag-ink)] leading-tight truncate">
                        {item.title}
                      </h2>
                      {item.price && (
                        <span className="text-sm font-medium text-[var(--ag-ink)] tabular-nums whitespace-nowrap">
                          €{formatNumber(item.price)}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[var(--ag-muted)] mt-1 truncate">
                      {metaParts.join(' · ')}
                    </p>
                  </div>
                </Link>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
