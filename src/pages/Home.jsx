import { useEffect, useState, useMemo } from 'react';
import { supabase } from '../supabaseClient';
import ContentCard from '../components/ContentCard';
import ExhibitionGallery from '../components/ExhibitionGallery';
import { Loader2, Search } from 'lucide-react';
import { useLanguage, useTranslatedContents } from '../LanguageContext';
import { useAtelier } from '../AtelierContext';
import ScrollVideoTest from '../components/ScrollVideoTest';
import { motion, AnimatePresence } from 'framer-motion';
import { Helmet } from 'react-helmet-async';
import SeoAlternates from '../components/SeoAlternates';
import Icon from '../components/Icon';

export default function Home() {
  const [contents, setContents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(null);

  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortOption, setSortOption] = useState('custom');
  const [viewMode, setViewMode] = useState('catalog'); // 'catalog' | 'exhibition'

  const { t, trText, language } = useLanguage();
  const { playSwitch, playTap } = useAtelier();
  const translatedContents = useTranslatedContents(contents);

  useEffect(() => {
    const fetchContents = async () => {
      try {
        setLoading(true);
        setFetchError(null);
        const { data, error } = await supabase
          .from('contents')
          .select('*')
          .eq('status', true);

        if (error) {
          console.error('Veri çekme hatası:', error);
          setFetchError(`Hata (${error.code}): ${error.message}`);
        } else {
          setContents(data || []);
        }
      } catch (err) {
        console.error('Beklenmeyen hata:', err);
        setFetchError(`Sistem Hatası: ${err.message}`);
      } finally {
        setLoading(false);
      }
    };
    fetchContents();
  }, []);

  const categories = useMemo(() => {
    const map = new Map();
    for (const c of contents) {
      const raw = c.category?.trim();
      if (!raw) continue;
      const key = raw.toLocaleLowerCase('tr');
      if (!map.has(key)) {
        map.set(key, raw);
      }
    }
    const sorted = Array.from(map.values()).sort((a, b) => a.localeCompare(b, 'tr'));
    return ['All', ...sorted];
  }, [contents]);

  const filteredContents = useMemo(() => {
    let result = [...translatedContents];

    if (selectedCategory !== 'All') {
      const targetRaw = selectedCategory.trim().toLocaleLowerCase('tr');
      const matchingIds = new Set(
        contents
          .filter((item) => item.category?.trim().toLocaleLowerCase('tr') === targetRaw)
          .map((item) => item.id)
      );
      result = result.filter((item) => matchingIds.has(item.id));
    }

    if (searchTerm.trim() !== '') {
      const lowerSearch = searchTerm.toLowerCase();
      result = result.filter(
        (item) =>
          item.title?.toLowerCase().includes(lowerSearch) ||
          item.summary?.toLowerCase().includes(lowerSearch) ||
          item.category?.toLowerCase().includes(lowerSearch) ||
          (item.tags && item.tags.some((tag) => tag.toLowerCase().includes(lowerSearch)))
      );
    }

    result.sort((a, b) => {
      if (sortOption === 'custom') {
        const orderA = a.sort_order ?? 999999;
        const orderB = b.sort_order ?? 999999;
        if (orderA !== orderB) return orderA - orderB;
        return new Date(b.created_at) - new Date(a.created_at);
      }
      if (sortOption === 'price_desc') return (b.price || 0) - (a.price || 0);
      if (sortOption === 'price_asc') return (a.price || 0) - (b.price || 0);
      if (sortOption === 'newest') return new Date(b.created_at) - new Date(a.created_at);
      if (sortOption === 'az') return (a.title || '').localeCompare(b.title || '');
      return 0;
    });

    return result;
  }, [contents, translatedContents, selectedCategory, searchTerm, sortOption]);

  // Açılış ekranındaki "en düşük aylık taksit" bilgisi
  const fromMonthly = useMemo(() => {
    const rates = contents
      .map((c) => parseFloat(c.monthly_rate))
      .filter((n) => Number.isFinite(n) && n > 0);
    return rates.length ? Math.min(...rates) : null;
  }, [contents]);

  const seoHead = (
    <>
      <Helmet htmlAttributes={{ lang: language }}>
        <title>{t('seo_home_title')}</title>
        <meta name="description" content={t('seo_home_desc')} />
        <meta property="og:title" content={t('seo_home_title')} />
        <meta property="og:description" content={t('seo_home_desc')} />
        <meta property="og:type" content="website" />
      </Helmet>
      <SeoAlternates path="/" />
    </>
  );

  if (loading || fetchError) {
    return (
      <div className="bg-[var(--ag-bg)] text-[var(--ag-ink)] transition-colors duration-500">
        {seoHead}
        <ScrollVideoTest fromMonthly={fromMonthly} />
        <section id="showroom-collection" className="max-w-7xl mx-auto px-6 md:px-10 pt-24 md:pt-32 pb-24">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-24">
              <Loader2 className="w-7 h-7 animate-spin mb-4" />
              <p className="text-xs uppercase tracking-[0.2em] text-[var(--ag-muted)]">{t('loading_vehicles')}</p>
            </div>
          ) : (
            <div className="bg-[var(--ag-surface)] border border-[var(--ag-border)] p-8">
              <h3 className="text-[var(--ag-ink)] font-medium text-base mb-2">{t('supabase_failed')}</h3>
              <p className="text-[var(--ag-muted)] font-mono text-xs break-all">{fetchError}</p>
            </div>
          )}
        </section>
      </div>
    );
  }

  return (
    <div className="bg-[var(--ag-bg)] text-[var(--ag-ink)] transition-colors duration-500">
      {seoHead}
      <ScrollVideoTest fromMonthly={fromMonthly} />

      <section id="showroom-collection" className="scroll-mt-16 max-w-7xl mx-auto px-6 md:px-10 pt-24 md:pt-32 pb-24">
        {/* Editorial Showroom Header */}
        <header className="mb-16 md:mb-20 border-b border-[var(--ag-border)] pb-12 flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <div>
            <p className="text-[11px] uppercase tracking-[0.24em] text-[var(--ag-accent)] font-medium mb-4">
              {t('showroom_subtitle')}
            </p>
            <h2 className="font-editorial text-5xl sm:text-6xl md:text-7xl font-normal text-[var(--ag-ink)] leading-[1.03] tracking-[-0.02em] max-w-3xl">
              {t('showroom_title_part1')}{' '}
              <span className="italic text-[var(--ag-muted)]">{t('showroom_title_part2')}</span>
            </h2>
          </div>
          <div className="lg:max-w-sm space-y-4">
            <p className="text-sm md:text-[15px] text-[var(--ag-muted)] leading-relaxed">
              {t('showroom_desc')}
            </p>
            <p className="text-[11px] uppercase tracking-[0.18em] text-[var(--ag-ink)] tabular-nums">
              {filteredContents.length} {t('vehicles_available_suffix')}
            </p>
          </div>
        </header>

        {/* Whisper-Quiet Editorial Filter Bar */}
        <div className="mb-14 space-y-5 border-b border-[var(--ag-border)] pb-6">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            {categories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    playSwitch(true);
                    setSelectedCategory(cat);
                  }}
                  className={`text-[11px] uppercase tracking-[0.16em] pb-1.5 whitespace-nowrap transition-colors border-b ${
                    active
                      ? 'text-[var(--ag-ink)] border-[var(--ag-ink)] font-medium'
                      : 'text-[var(--ag-muted)] border-transparent hover:text-[var(--ag-ink)]'
                  }`}
                >
                  {cat === 'All' ? t('all_vehicles') : trText(cat)}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 border-t border-[var(--ag-border)]/60">
            {/* Sergi / Katalog Switcher */}
            <div className="inline-flex items-center border border-[var(--ag-border-strong)] bg-[var(--ag-surface)] self-start">
              <button
                type="button"
                onClick={() => {
                  playSwitch(true);
                  setViewMode('exhibition');
                }}
                className={`inline-flex items-center gap-1.5 px-4 py-1.5 text-[10px] uppercase tracking-[0.2em] transition-colors ${
                  viewMode === 'exhibition'
                    ? 'bg-[var(--ag-btn-bg)] text-[var(--ag-btn-ink)]'
                    : 'text-[var(--ag-muted)] hover:text-[var(--ag-ink)]'
                }`}
              >
                <Icon name="view_carousel" className="text-[14px]" />
                <span>{t('view_exhibition')}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  playSwitch(false);
                  setViewMode('catalog');
                }}
                className={`inline-flex items-center gap-1.5 px-4 py-1.5 text-[10px] uppercase tracking-[0.2em] transition-colors ${
                  viewMode === 'catalog'
                    ? 'bg-[var(--ag-btn-bg)] text-[var(--ag-btn-ink)]'
                    : 'text-[var(--ag-muted)] hover:text-[var(--ag-ink)]'
                }`}
              >
                <Icon name="grid_view" className="text-[14px]" />
                <span>{t('view_catalog')}</span>
              </button>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[var(--ag-muted)] absolute left-0 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onFocus={playTap}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={t('search_models_placeholder')}
                  className="w-full sm:w-60 bg-transparent border-b border-[var(--ag-border-strong)] focus:border-[var(--ag-ink)] pl-6 pr-2 py-1.5 text-xs text-[var(--ag-ink)] placeholder:text-[var(--ag-muted)]/70 focus:outline-none transition-colors"
                />
              </div>

              <select
                aria-label={t('sort_by')}
                value={sortOption}
                onChange={(e) => {
                  playSwitch(true);
                  setSortOption(e.target.value);
                }}
                className="bg-[var(--ag-bg)] border-b border-[var(--ag-border-strong)] focus:border-[var(--ag-ink)] py-1.5 pr-4 text-[11px] uppercase tracking-[0.14em] text-[var(--ag-ink)] focus:outline-none cursor-pointer transition-colors"
              >
                <option value="custom">{t('sort_curation')}</option>
                <option value="price_desc">{t('sort_price_desc')}</option>
                <option value="price_asc">{t('sort_price_asc')}</option>
                <option value="newest">{t('sort_newest_short')}</option>
                <option value="az">{t('sort_az')}</option>
              </select>
            </div>
          </div>
        </div>

        {/* Collection Display */}
        {filteredContents.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="py-24 text-center border border-[var(--ag-border)] bg-[var(--ag-surface)] space-y-4"
          >
            <p className="font-editorial text-3xl text-[var(--ag-ink)]">
              {t('no_matching_vehicles')}
            </p>
            <button
              type="button"
              onClick={() => {
                playSwitch(false);
                setSearchTerm('');
                setSelectedCategory('All');
              }}
              className="text-xs uppercase tracking-[0.18em] text-[var(--ag-accent)] border-b border-[var(--ag-accent)] pb-1 hover:text-[var(--ag-ink)] hover:border-[var(--ag-ink)] transition-colors"
            >
              {t('clear_filters')}
            </button>
          </motion.div>
        ) : viewMode === 'exhibition' ? (
          <ExhibitionGallery items={filteredContents} />
        ) : (
          <motion.div
            layout
            className="grid grid-cols-1 md:grid-cols-2 gap-x-10 lg:gap-x-12 gap-y-14 lg:gap-y-16"
          >
            <AnimatePresence>
              {filteredContents.map((content) => (
                <motion.div
                  key={content.id}
                  layout
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 12 }}
                  transition={{ duration: 0.35 }}
                >
                  <ContentCard content={content} />
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        )}

        {/* Quiet Luxury Atelier Standards Strip */}
        <section className="mt-28 pt-16 border-t border-[var(--ag-border)]">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-12">
            <div className="space-y-3">
              <p className="text-[11px] uppercase tracking-[0.2em] text-[var(--ag-accent)]">{t('atelier_1_label')}</p>
              <h2 className="font-editorial text-2xl text-[var(--ag-ink)]">{t('atelier_1_title')}</h2>
              <p className="text-sm text-[var(--ag-muted)] leading-relaxed">{t('atelier_1_desc')}</p>
            </div>
            <div className="space-y-3">
              <p className="text-[11px] uppercase tracking-[0.2em] text-[var(--ag-accent)]">{t('atelier_2_label')}</p>
              <h2 className="font-editorial text-2xl text-[var(--ag-ink)]">{t('atelier_2_title')}</h2>
              <p className="text-sm text-[var(--ag-muted)] leading-relaxed">{t('atelier_2_desc')}</p>
            </div>
            <div className="space-y-3">
              <p className="text-[11px] uppercase tracking-[0.2em] text-[var(--ag-accent)]">{t('atelier_3_label')}</p>
              <h2 className="font-editorial text-2xl text-[var(--ag-ink)]">{t('atelier_3_title')}</h2>
              <p className="text-sm text-[var(--ag-muted)] leading-relaxed">{t('atelier_3_desc')}</p>
            </div>
          </div>
        </section>
      </section>
    </div>
  );
}
