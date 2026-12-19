import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../LanguageContext';

export default function Footer() {
  const { t } = useLanguage();

  return (
    <footer className="bg-[#EFECE6] border-t border-[#E5E1D8] text-[#111110]">
      <div className="max-w-7xl mx-auto px-6 md:px-10 py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-[#DDD8CE]">
          <div className="md:col-span-5 space-y-4">
            <div className="text-sm font-medium tracking-[0.28em] uppercase text-[#111110]">
              AutoRaten
            </div>
            <p className="text-sm text-[#6B6860] max-w-sm leading-relaxed">
              {t('footer_tagline')}
            </p>
          </div>

          <div className="md:col-span-3 space-y-3">
            <p className="text-[11px] uppercase tracking-[0.18em] text-[#8F754F] font-medium">
              {t('footer_explore')}
            </p>
            <div className="flex flex-col gap-2.5 text-sm text-[#6B6860]">
              <Link to="/" className="hover:text-[#111110] transition-colors">
                {t('nav_showroom')}
              </Link>
              <Link to="/services" className="hover:text-[#111110] transition-colors">
                {t('nav_services')}
              </Link>
            </div>
          </div>

          <div className="md:col-span-4 space-y-3">
            <p className="text-[11px] uppercase tracking-[0.18em] text-[#8F754F] font-medium">
              {t('footer_legal')}
            </p>
            <div className="flex flex-wrap gap-x-6 gap-y-2.5 text-xs uppercase tracking-[0.12em] text-[#6B6860]">
              <a href="#" className="hover:text-[#111110] transition-colors">
                {t('terms_of_use')}
              </a>
              <a href="#" className="hover:text-[#111110] transition-colors">
                {t('privacy_policy')}
              </a>
              <a href="#" className="hover:text-[#111110] transition-colors">
                {t('legal_notice')}
              </a>
              <a href="#" className="hover:text-[#111110] transition-colors">
                {t('imprint')}
              </a>
            </div>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row justify-between items-center gap-4 text-[11px] uppercase tracking-[0.14em] text-[#6B6860]">
          <p>© {new Date().getFullYear()} AutoRaten. {t('footer_rights_clean')}</p>
          <p className="text-[#8F754F]">Curated Automotive Gallery</p>
        </div>
      </div>
    </footer>
  );
}
