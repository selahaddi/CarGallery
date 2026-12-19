import { useEffect, useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import { useLanguage } from '../LanguageContext';

const CUSTOMER_SITE_URL = import.meta.env.VITE_CUSTOMER_SITE_URL || 'http://localhost:5173';

export default function PanelNavbar() {
  const [session, setSession] = useState(null);
  const [langDropdownOpen, setLangDropdownOpen] = useState(false);
  const { language, setLanguage, t } = useLanguage();
  const navigate = useNavigate();
  const langDropdownRef = useRef(null);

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
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate('/login');
  };

  return (
    <header
      className="fixed top-4 left-1/2 -translate-x-1/2 w-[95%] max-w-container-max liquid-glass-nav rounded-2xl backdrop-blur-2xl bg-white/80 border border-border-subtle shadow-sm"
      style={{ zIndex: 9999 }}
    >
      <div className="flex justify-between items-center px-4 sm:px-6 py-3 w-full gap-4">
        <div className="flex items-center gap-3 sm:gap-4">
          <Link to="/" className="font-h3 text-lg sm:text-xl tracking-tighter text-primary flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-accent-indigo rounded-full"></span>
            <span>AutoRaten</span>
          </Link>
          <span className="px-2.5 py-1 rounded-lg bg-accent-indigo/10 border border-accent-indigo/20 text-[10px] sm:text-xs font-label-caps text-accent-indigo uppercase tracking-widest">
            Yönetim Paneli
          </span>
        </div>

        <div className="flex items-center gap-2 sm:gap-4">
          <a
            href={CUSTOMER_SITE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-border-subtle bg-surface-container-low hover:bg-surface-container-high text-xs font-label-caps text-primary transition-colors"
          >
            <span className="material-symbols-outlined text-sm text-secondary">open_in_new</span>
            <span>Müşteri Sitesi</span>
          </a>

          {/* Language Switcher */}
          <div className="relative" ref={langDropdownRef}>
            <button
              onClick={() => setLangDropdownOpen(!langDropdownOpen)}
              className="flex items-center gap-1 px-3 py-1.5 rounded-xl border border-border-subtle hover:bg-surface-container-low transition-colors outline-none"
            >
              <span className="material-symbols-outlined text-secondary text-sm">language</span>
              <span className="uppercase text-xs font-label-caps text-primary">{language}</span>
            </button>

            {langDropdownOpen && (
              <div className="absolute right-0 mt-2 w-28 rounded-xl bg-surface/95 backdrop-blur-xl border border-border-subtle shadow-xl overflow-hidden z-50">
                <button
                  onClick={() => { setLanguage('tr'); setLangDropdownOpen(false); }}
                  className={`w-full text-left px-4 py-2 text-sm font-body-md transition-colors ${language === 'tr' ? 'text-primary font-bold bg-surface-container-low' : 'text-secondary hover:bg-surface-container-low'}`}
                >
                  Türkçe
                </button>
                <button
                  onClick={() => { setLanguage('en'); setLangDropdownOpen(false); }}
                  className={`w-full text-left px-4 py-2 text-sm font-body-md transition-colors ${language === 'en' ? 'text-primary font-bold bg-surface-container-low' : 'text-secondary hover:bg-surface-container-low'}`}
                >
                  English
                </button>
                <button
                  onClick={() => { setLanguage('de'); setLangDropdownOpen(false); }}
                  className={`w-full text-left px-4 py-2 text-sm font-body-md transition-colors ${language === 'de' ? 'text-primary font-bold bg-surface-container-low' : 'text-secondary hover:bg-surface-container-low'}`}
                >
                  Deutsch
                </button>
              </div>
            )}
          </div>

          {session && (
            <div className="flex items-center gap-2 sm:gap-3">
              {session.user?.email && (
                <span className="hidden md:inline-block text-xs text-secondary font-medium px-2">
                  {session.user.email}
                </span>
              )}
              <button
                onClick={handleSignOut}
                className="flex items-center gap-1.5 bg-surface-container-low border border-border-subtle text-primary px-3.5 py-1.5 rounded-xl font-label-caps text-xs hover:bg-error/10 hover:text-error hover:border-error/30 active:scale-95 transition-all"
              >
                <span className="material-symbols-outlined text-sm">logout</span>
                <span>{t('btn_signout')}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
