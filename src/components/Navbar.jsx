import { Link, useLocation } from 'react-router-dom';
import { useEffect, useState, useRef } from 'react';
import { useLanguage } from '../LanguageContext';

export default function Navbar() {
  const [langDropdownOpen, setLangDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isOverDarkHero, setIsOverDarkHero] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { language, setLanguage, t } = useLanguage();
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
          // Switch cleanly to light navbar as the video begins its Warm Gallery fade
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

  const navSurfaceClass = isOverDarkHero
    ? 'bg-gradient-to-b from-[#0B0B0A]/80 via-[#0B0B0A]/45 to-transparent border-b border-white/10'
    : scrolled
    ? 'bg-[#F7F5F0]/96 backdrop-blur-md border-b border-[#E5E1D8] shadow-[0_1px_12px_rgba(17,17,16,0.04)]'
    : 'bg-[#F7F5F0]/95 backdrop-blur-sm border-b border-[#E5E1D8]/70';

  const brandTextClass = isOverDarkHero ? 'text-[#F7F5F0]' : 'text-[#111110]';
  const activeLinkClass = isOverDarkHero
    ? 'text-[#F7F5F0] border-[#F7F5F0] font-medium'
    : 'text-[#111110] border-[#111110] font-medium';
  const inactiveLinkClass = isOverDarkHero
    ? 'text-[#F7F5F0]/80 border-transparent hover:text-[#F7F5F0]'
    : 'text-[#524F48] border-transparent hover:text-[#111110]';
  const langBtnClass = isOverDarkHero
    ? 'text-[#F7F5F0] hover:text-white'
    : 'text-[#111110] hover:text-[#8F754F]';

  return (
    <nav
      className={`fixed top-0 inset-x-0 transition-all duration-300 ${navSurfaceClass}`}
      style={{ zIndex: 9999 }}
    >
      <div className="max-w-7xl mx-auto px-6 md:px-10 h-20 flex items-center justify-between">
        {/* Wordmark */}
        <Link
          to="/"
          className={`text-sm md:text-[15px] font-medium tracking-[0.28em] uppercase hover:opacity-80 transition-colors ${brandTextClass}`}
        >
          AutoRaten
        </Link>

        {/* Center Navigation */}
        <div className="hidden md:flex items-center gap-10">
          <Link
            to="/"
            className={`text-[11px] uppercase tracking-[0.18em] py-1 transition-colors border-b ${
              isActive('/') ? activeLinkClass : inactiveLinkClass
            }`}
          >
            {t('nav_showroom')}
          </Link>
          <Link
            to="/services"
            className={`text-[11px] uppercase tracking-[0.18em] py-1 transition-colors border-b ${
              isActive('/services') ? activeLinkClass : inactiveLinkClass
            }`}
          >
            {t('nav_services')}
          </Link>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-5">
          <div className="relative" ref={langDropdownRef}>
            <button
              type="button"
              onClick={() => setLangDropdownOpen(!langDropdownOpen)}
              className={`flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] transition-colors py-1.5 ${langBtnClass}`}
              aria-label="Language"
            >
              <span>{language}</span>
              <span className="material-symbols-outlined text-[15px]">expand_more</span>
            </button>

            {langDropdownOpen && (
              <div className="absolute right-0 mt-3 w-32 bg-[#FFFFFF] border border-[#E5E1D8] shadow-[0_12px_36px_rgba(17,17,16,0.12)] py-1 z-50">
                {[
                  { code: 'tr', label: 'Türkçe' },
                  { code: 'en', label: 'English' },
                  { code: 'de', label: 'Deutsch' },
                ].map((opt) => (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => {
                      setLanguage(opt.code);
                      setLangDropdownOpen(false);
                    }}
                    className={`w-full text-left px-4 py-2 text-xs tracking-wide transition-colors ${
                      language === opt.code
                        ? 'text-[#111110] font-semibold bg-[#F7F5F0]'
                        : 'text-[#524F48] hover:bg-[#F7F5F0]/70 hover:text-[#111110]'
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
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Menu"
          >
            <span className="material-symbols-outlined text-2xl">
              {mobileMenuOpen ? 'close' : 'menu'}
            </span>
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div
          className={`md:hidden border-t px-6 py-6 flex flex-col gap-5 ${
            isOverDarkHero
              ? 'bg-[#0B0B0A]/95 border-white/10 text-[#F7F5F0]'
              : 'bg-[#F7F5F0] border-[#E5E1D8] text-[#111110]'
          }`}
        >
          <Link
            to="/"
            onClick={() => setMobileMenuOpen(false)}
            className={`text-xs uppercase tracking-[0.2em] ${
              isActive('/')
                ? 'font-semibold opacity-100'
                : 'opacity-75 hover:opacity-100'
            }`}
          >
            {t('nav_showroom')}
          </Link>
          <Link
            to="/services"
            onClick={() => setMobileMenuOpen(false)}
            className={`text-xs uppercase tracking-[0.2em] ${
              isActive('/services')
                ? 'font-semibold opacity-100'
                : 'opacity-75 hover:opacity-100'
            }`}
          >
            {t('nav_services')}
          </Link>
        </div>
      )}
    </nav>
  );
}
