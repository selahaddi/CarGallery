import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../LanguageContext';
import { useAtelier } from '../AtelierContext';

export default function Footer() {
  const { t } = useLanguage();
  const { playTap } = useAtelier();

  return (
    <footer className="bg-[var(--ag-bg-elevated)] border-t border-[var(--ag-border)] text-[var(--ag-ink)] transition-colors duration-500">
      <div className="max-w-7xl mx-auto px-6 md:px-10 py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-[var(--ag-border-strong)]">
          <div className="md:col-span-5 space-y-4">
            <div className="text-sm font-medium tracking-[0.28em] uppercase text-[var(--ag-ink)]">
              AutoRaten
            </div>
            <p className="text-sm text-[var(--ag-muted)] max-w-sm leading-relaxed">
              {t('footer_tagline')}
            </p>
          </div>

          <div className="md:col-span-3 space-y-3">
            <p className="text-[11px] uppercase tracking-[0.18em] text-[var(--ag-accent)] font-medium">
              {t('footer_explore')}
            </p>
            <div className="flex flex-col gap-2.5 text-sm text-[var(--ag-muted)]">
              <Link to="/" onClick={playTap} className="hover:text-[var(--ag-ink)] transition-colors">
                {t('nav_showroom')}
              </Link>
              <Link to="/services" onClick={playTap} className="hover:text-[var(--ag-ink)] transition-colors">
                {t('nav_services')}
              </Link>
            </div>
          </div>

          <div className="md:col-span-4 space-y-3">
            <p className="text-[11px] uppercase tracking-[0.18em] text-[var(--ag-accent)] font-medium">
              {t('footer_legal')}
            </p>
            <div className="flex flex-wrap gap-x-6 gap-y-2.5 text-xs uppercase tracking-[0.12em] text-[var(--ag-muted)]">
              <a href="#" className="hover:text-[var(--ag-ink)] transition-colors">
                {t('terms_of_use')}
              </a>
              <a href="#" className="hover:text-[var(--ag-ink)] transition-colors">
                {t('privacy_policy')}
              </a>
              <a href="#" className="hover:text-[var(--ag-ink)] transition-colors">
                {t('legal_notice')}
              </a>
              <a href="#" className="hover:text-[var(--ag-ink)] transition-colors">
                {t('imprint')}
              </a>
            </div>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row justify-between items-center gap-4 text-[11px] uppercase tracking-[0.14em] text-[var(--ag-muted)]">
          <p>© {new Date().getFullYear()} AutoRaten. {t('footer_rights_clean')}</p>
          <p className="text-[var(--ag-accent)]">Curated Automotive Gallery</p>
        </div>
      </div>
    </footer>
  );
}
