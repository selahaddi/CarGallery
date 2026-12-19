import { useEffect, useState, useMemo } from 'react';
import { supabase } from '../supabaseClient';
import ContentCard from '../components/ContentCard';
import ExhibitionGallery from '../components/ExhibitionGallery';
import { Loader2, Search } from 'lucide-react';
import { useLanguage, useTranslatedContents } from '../LanguageContext';
import ScrollVideoTest from '../components/ScrollVideoTest';
import { motion, AnimatePresence } from 'framer-motion';

export default function Home() {
  const [contents, setContents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(null);

  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortOption, setSortOption] = useState('custom');
  const [viewMode, setViewMode] = useState('exhibition'); // 'exhibition' | 'catalog'

  const { t, trText } = useLanguage();
  const translatedContents = useTranslatedContents(contents);

  useEffect(() => {
    fetchContents();
  }, []);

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

  // Dynamic categories from actual DB vehicles (case-insensitive deduplicated & sorted)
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

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-[#F7F5F0]">
        <Loader2 className="w-7 h-7 animate-spin text-[#111110] mb-4" />
        <p className="text-xs uppercase tracking-[0.2em] text-[#6B6860]">{t('loading_vehicles')}</p>
      </div>
    );
  }

  if (fetchError) {
    return (
      <div className="max-w-7xl mx-auto px-6 md:px-10 pt-36 pb-20">
        <div className="bg-white border border-[#E5E1D8] p-8">
          <h3 className="text-[#111110] font-medium text-base mb-2">{t('supabase_failed')}</h3>
          <p className="text-[#6B6860] font-mono text-xs break-all">{fetchError}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#F7F5F0] text-[#111110]">
      <ScrollVideoTest />

      <section id="showroom-collection" className="scroll-mt-16 max-w-7xl mx-auto px-6 md:px-10 pt-24 md:pt-32 pb-24">
        {/* Editorial Showroom Header */}
        <header className="mb-16 md:mb-20 border-b border-[#E5E1D8] pb-12 flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <div>
            <p className="text-[11px] uppercase tracking-[0.24em] text-[#8F754F] font-medium mb-4">
              {t('showroom_subtitle')}
            </p>
            <h1 className="font-editorial text-5xl sm:text-6xl md:text-7xl font-normal text-[#111110] leading-[1.03] tracking-[-0.02em] max-w-3xl">
              {t('showroom_title_part1')}{' '}
              <span className="italic text-[#6B6860]">{t('showroom_title_part2')}</span>
            </h1>
          </div>
          <div className="lg:max-w-sm space-y-4">
            <p className="text-sm md:text-[15px] text-[#6B6860] leading-relaxed">
              {t('showroom_desc')}
            </p>
            <p className="text-[11px] uppercase tracking-[0.18em] text-[#111110] tabular-nums">
              {filteredContents.length} {t('vehicles_available_suffix')}
            </p>
          </div>
        </header>

        {/* Whisper-Quiet Editorial Filter Bar */}
        <div className="mb-14 space-y-5 border-b border-[#E5E1D8] pb-6">
          {/* Dynamic Category Underline Tabs (wraps cleanly so nothing gets clipped) */}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            {categories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`text-[11px] uppercase tracking-[0.16em] pb-1.5 whitespace-nowrap transition-colors border-b ${
                    active
                      ? 'text-[#111110] border-[#111110] font-medium'
                      : 'text-[#6B6860] border-transparent hover:text-[#111110]'
                  }`}
                >
                  {cat === 'All' ? t('all_vehicles') : trText(cat)}
                </button>
              );
            })}
          </div>

          {/* Minimal View Mode + Search & Sort Row */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 border-t border-[#E5E1D8]/60">
            {/* Sergi / Katalog Switcher */}
            <div className="inline-flex items-center border border-[#DDD8CE] bg-white/70 self-start">
              <button
                type="button"
                onClick={() => setViewMode('exhibition')}
                className={`inline-flex items-center gap-1.5 px-4 py-1.5 text-[10px] uppercase tracking-[0.2em] transition-colors ${
                  viewMode === 'exhibition'
                    ? 'bg-[#111110] text-[#F7F5F0]'
                    : 'text-[#6B6860] hover:text-[#111110]'
                }`}
              >
                <span className="material-symbols-outlined text-[14px]">view_carousel</span>
                <span>{t('view_exhibition')}</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('catalog')}
                className={`inline-flex items-center gap-1.5 px-4 py-1.5 text-[10px] uppercase tracking-[0.2em] transition-colors ${
                  viewMode === 'catalog'
                    ? 'bg-[#111110] text-[#F7F5F0]'
                    : 'text-[#6B6860] hover:text-[#111110]'
                }`}
              >
                <span className="material-symbols-outlined text-[14px]">grid_view</span>
                <span>{t('view_catalog')}</span>
              </button>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#6B6860] absolute left-0 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={t('search_models_placeholder')}
                  className="w-full sm:w-60 bg-transparent border-b border-[#D8D3C8] focus:border-[#111110] pl-6 pr-2 py-1.5 text-xs text-[#111110] placeholder:text-[#6B6860]/70 focus:outline-none transition-colors"
                />
              </div>

              <select
                aria-label={t('sort_by')}
                value={sortOption}
                onChange={(e) => setSortOption(e.target.value)}
                className="bg-transparent border-b border-[#D8D3C8] focus:border-[#111110] py-1.5 pr-4 text-[11px] uppercase tracking-[0.14em] text-[#111110] focus:outline-none cursor-pointer"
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

        {/* Collection Display: Exhibition Hall vs Catalog Grid */}
        {filteredContents.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="py-24 text-center border border-[#E5E1D8] bg-white/60 space-y-4"
          >
            <p className="font-editorial text-3xl text-[#111110]">
              {t('no_matching_vehicles')}
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchTerm('');
                setSelectedCategory('All');
              }}
              className="text-xs uppercase tracking-[0.18em] text-[#8F754F] border-b border-[#8F754F] pb-1 hover:text-[#111110] hover:border-[#111110] transition-colors"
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
        <section className="mt-28 pt-16 border-t border-[#E5E1D8]">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-12">
            <div className="space-y-3">
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#8F754F]">{t('atelier_1_label')}</p>
              <h2 className="font-editorial text-2xl text-[#111110]">{t('atelier_1_title')}</h2>
              <p className="text-sm text-[#6B6860] leading-relaxed">
                {t('atelier_1_desc')}
              </p>
            </div>
            <div className="space-y-3">
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#8F754F]">{t('atelier_2_label')}</p>
              <h2 className="font-editorial text-2xl text-[#111110]">{t('atelier_2_title')}</h2>
              <p className="text-sm text-[#6B6860] leading-relaxed">
                {t('atelier_2_desc')}
              </p>
            </div>
            <div className="space-y-3">
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#8F754F]">{t('atelier_3_label')}</p>
              <h2 className="font-editorial text-2xl text-[#111110]">{t('atelier_3_title')}</h2>
              <p className="text-sm text-[#6B6860] leading-relaxed">
                {t('atelier_3_desc')}
              </p>
            </div>
          </div>
        </section>
      </section>
    </div>
  );
}
