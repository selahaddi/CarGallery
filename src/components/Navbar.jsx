import { Link, useLocation } from 'react-router-dom';
import { useEffect, useState, useRef } from 'react';
import { Sun, Moon, Volume2, VolumeX } from 'lucide-react';
import { useLanguage } from '../LanguageContext';
import { useAtelier } from '../AtelierContext';
import Icon from './Icon';

export default function Navbar() {
  const [langDropdownOpen, setLangDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isOverDarkHero, setIsOverDarkHero] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { language, setLanguage, t } = useLanguage();
  const { isNight, soundEnabled, toggleAtelierMode, toggleSound, playSwitch } = useAtelier();
  const location = useLocation();
  const langDropdownRef = useRef(null);

  useEffect(() => {
    const updateNavTheme = () => {
      const y = window.scrollY;
      setScrolled(y > 24);

      if (location.pathname === '/') {
        const heroEl = document.querySelector('.scroll-test-wrapper .scroll-container');
        if (heroEl) {
          const rect = heroEl.getBoundingClientRect();
          const maxScroll = Math.max(1, rect.height - window.innerHeight);
          const progress = Math.min(1, Math.max(0, -rect.top / maxScroll));
          setIsOverDarkHero(progress < 0.8);
          return;
        }
      }
      setIsOverDarkHero(false);
    };

    updateNavTheme();
    window.addEventListener('scroll', updateNavTheme, { passive: true });
    window.addEventListener('resize', updateNavTheme);
    const timer = setTimeout(updateNavTheme, 120);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('scroll', updateNavTheme);
      window.removeEventListener('resize', updateNavTheme);
    };
  }, [location.pathname]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (langDropdownRef.current && !langDropdownRef.current.contains(e.target)) {
        setLangDropdownOpen(false);
      }
    };
    if (langDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('touchstart', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [langDropdownOpen]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const isActive = (path) => location.pathname === path;
  const useLightText = isOverDarkHero || isNight;

  const navSurfaceClass = isOverDarkHero
    ? 'bg-gradient-to-b from-[#0B0B0A]/85 via-[#0B0B0A]/45 to-transparent border-b border-white/10'
    : 'bg-[var(--ag-nav-bg)] backdrop-blur-md border-b border-[var(--ag-border)]' +
      (scrolled ? ' shadow-[0_1px_14px_rgba(0,0,0,0.06)]' : '');

  const brandTextClass = useLightText ? 'text-[#F7F5F0]' : 'text-[var(--ag-ink)]';
  const activeLinkClass = useLightText
    ? 'text-[#F7F5F0] border-[#F7F5F0] font-medium'
    : 'text-[var(--ag-ink)] border-[var(--ag-ink)] font-medium';
  const inactiveLinkClass = useLightText
    ? 'text-[#F7F5F0]/75 border-transparent hover:text-[#F7F5F0]'
    : 'text-[var(--ag-muted)] border-transparent hover:text-[var(--ag-ink)]';
  const controlBtnClass = useLightText
    ? 'text-[#F7F5F0]/85 border-white/20 hover:border-white/50 hover:text-white'
    : 'text-[var(--ag-ink)] border-[var(--ag-border-strong)] hover:border-[var(--ag-ink)]';

  return (
    <nav
      className={`fixed top-0 inset-x-0 transition-all duration-300 ${navSurfaceClass}`}
      style={{ zIndex: 9999 }}
    >
      <div className="max-w-7xl mx-auto px-6 md:px-10 h-20 flex items-center justify-between gap-4">
        {/* Wordmark */}
        <Link
          to="/"
          onClick={() => playSwitch(true)}
          className={`text-sm md:text-[15px] font-medium tracking-[0.28em] uppercase hover:opacity-80 transition-colors shrink-0 ${brandTextClass}`}
        >
          AutoRaten
        </Link>

        {/* Center Navigation */}
        <div className="hidden md:flex items-center gap-10">
          <Link
            to="/"
            onClick={() => playSwitch(true)}
            className={`text-[11px] uppercase tracking-[0.18em] py-1 transition-colors border-b ${
              isActive('/') ? activeLinkClass : inactiveLinkClass
            }`}
          >
            {t('nav_showroom')}
          </Link>
          <Link
            to="/services"
            onClick={() => playSwitch(true)}
            className={`text-[11px] uppercase tracking-[0.18em] py-1 transition-colors border-b ${
              isActive('/services') ? activeLinkClass : inactiveLinkClass
            }`}
          >
            {t('nav_services')}
          </Link>
        </div>

        {/* Right Controls: Gallery Lighting (Day/Night) + Acoustic Toggle + Language */}
        <div className="flex items-center gap-2.5 sm:gap-3.5">
          {/* Day / Night Spotlight Switch */}
          <button
            type="button"
            onClick={toggleAtelierMode}
            title={isNight ? t('theme_to_day') : t('theme_to_night')}
            aria-label={isNight ? t('theme_to_day') : t('theme_to_night')}
            aria-pressed={isNight}
            className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 border text-[10px] uppercase tracking-[0.18em] transition-colors ${controlBtnClass}`}
          >
            {/* Simge ve etiket aynı şeyi gösterir: şu anki mod */}
            {isNight ? <Moon className="w-3.5 h-3.5 text-[#C8B28E]" /> : <Sun className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{isNight ? t('atelier_night') : t('atelier_day')}</span>
          </button>

          {/* Tactile Sound Switch */}
          <button
            type="button"
            onClick={toggleSound}
            title={soundEnabled ? t('sound_on') : t('sound_off')}
            className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 border text-[10px] uppercase tracking-[0.18em] transition-colors ${controlBtnClass}`}
          >
            {soundEnabled ? (
              <Volume2 className="w-3.5 h-3.5 text-[#C8B28E]" />
            ) : (
              <VolumeX className="w-3.5 h-3.5 opacity-70" />
            )}
            <span className="hidden lg:inline">{soundEnabled ? t('sound_on') : t('sound_off')}</span>
          </button>

          {/* Language Switcher */}
          <div className="relative" ref={langDropdownRef}>
            <button
              type="button"
              onClick={() => {
                playSwitch(!langDropdownOpen);
                setLangDropdownOpen(!langDropdownOpen);
              }}
              className={`flex items-center gap-1 text-[11px] uppercase tracking-[0.16em] transition-colors py-1.5 px-1 ${
                useLightText ? 'text-[#F7F5F0]' : 'text-[var(--ag-ink)]'
              }`}
              aria-label="Language"
            >
              <span>{language}</span>
              <Icon name="expand_more" className="text-[15px]" />
            </button>

            {langDropdownOpen && (
              <div className="absolute right-0 mt-3 w-32 bg-[var(--ag-surface)] border border-[var(--ag-border)] shadow-[0_12px_36px_rgba(0,0,0,0.22)] py-1 z-50">
                {[
                  { code: 'de', label: 'Deutsch' },
                  { code: 'en', label: 'English' },
                  { code: 'fr', label: 'Français' },
                  { code: 'tr', label: 'Türkçe' },
                ].map((opt) => (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => {
                      playSwitch(true);
                      setLanguage(opt.code);
                      setLangDropdownOpen(false);
                    }}
                    className={`w-full text-left px-4 py-2 text-xs tracking-wide transition-colors ${
                      language === opt.code
                        ? 'text-[var(--ag-ink)] font-semibold bg-[var(--ag-bg)]'
                        : 'text-[var(--ag-muted)] hover:bg-[var(--ag-bg)] hover:text-[var(--ag-ink)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            className={`md:hidden flex items-center justify-center p-1.5 transition-colors ${brandTextClass}`}
            onClick={() => {
              playSwitch(!mobileMenuOpen);
              setMobileMenuOpen(!mobileMenuOpen);
            }}
            aria-label="Menu"
          >
            <Icon name={mobileMenuOpen ? 'close' : 'menu'} className="text-2xl" />
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div
          className={`md:hidden border-t px-6 py-6 flex flex-col gap-5 ${
            useLightText
              ? 'bg-[#0B0B0A]/95 border-white/10 text-[#F7F5F0]'
              : 'bg-[var(--ag-bg)] border-[var(--ag-border)] text-[var(--ag-ink)]'
          }`}
        >
          <Link
            to="/"
            onClick={() => {
              playSwitch(true);
              setMobileMenuOpen(false);
            }}
            className={`text-xs uppercase tracking-[0.2em] ${
              isActive('/') ? 'font-semibold opacity-100' : 'opacity-75 hover:opacity-100'
            }`}
          >
            {t('nav_showroom')}
          </Link>
          <Link
            to="/services"
            onClick={() => {
              playSwitch(true);
              setMobileMenuOpen(false);
            }}
            className={`text-xs uppercase tracking-[0.2em] ${
              isActive('/services') ? 'font-semibold opacity-100' : 'opacity-75 hover:opacity-100'
            }`}
          >
            {t('nav_services')}
          </Link>
        </div>
      )}
    </nav>
  );
}
