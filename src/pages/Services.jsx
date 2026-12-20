import { Helmet } from 'react-helmet-async';
import SeoAlternates from '../components/SeoAlternates';
import { Link } from 'react-router-dom';
import { useLanguage } from '../LanguageContext';
import { useAtelier } from '../AtelierContext';
import Icon from '../components/Icon';

export default function Services() {
  const { t, language } = useLanguage();
  const { playNavigate, playHover } = useAtelier();

  const services = [
    { num: '01', title: t('srv1_title'), desc: t('srv1_desc') },
    { num: '02', title: t('srv2_title'), desc: t('srv2_desc') },
    { num: '03', title: t('srv3_title'), desc: t('srv3_desc') },
    { num: '04', title: t('srv4_title'), desc: t('srv4_desc') },
    { num: '05', title: t('srv5_title'), desc: t('srv5_desc') },
  ];

  const steps = [
    { num: '01', title: t('step1_title'), desc: t('step1_desc') },
    { num: '02', title: t('step2_title'), desc: t('step2_desc') },
    { num: '03', title: t('step3_title'), desc: t('step3_desc') },
    { num: '04', title: t('step4_title'), desc: t('step4_desc') },
    { num: '05', title: t('step5_title'), desc: t('step5_desc') },
  ];

  return (
    <div className="bg-[var(--ag-bg)] text-[var(--ag-ink)] pt-28 pb-24 min-h-screen transition-colors duration-500">
      <Helmet htmlAttributes={{ lang: language }}>
        <title>{t('seo_services_title')}</title>
        <meta name="description" content={t('hero_services_desc')} />
        <meta property="og:title" content={t('seo_services_title')} />
        <meta property="og:description" content={t('hero_services_desc')} />
      </Helmet>
      <SeoAlternates path="/services" />
      <div className="max-w-7xl mx-auto px-6 md:px-10">
        {/* Hero */}
        <header className="pb-14 border-b border-[var(--ag-border)] flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <div>
            <p className="text-[11px] uppercase tracking-[0.24em] text-[var(--ag-accent)] font-medium mb-4">
              {t('hero_services_subtitle')}
            </p>
            <h1 className="font-editorial text-5xl sm:text-6xl md:text-7xl font-normal text-[var(--ag-ink)] leading-[1.04] max-w-3xl">
              {t('hero_services_title')}
            </h1>
          </div>
          <div className="lg:max-w-sm space-y-6">
            <p className="text-sm md:text-[15px] text-[var(--ag-muted)] leading-relaxed">
              {t('hero_services_desc')}
            </p>
            <Link
              to="/"
              onClick={() => playNavigate()}
              className="inline-flex items-center gap-2 bg-[var(--ag-btn-bg)] text-[var(--ag-btn-ink)] px-7 py-3.5 text-[11px] uppercase tracking-[0.2em] hover:bg-[var(--ag-btn-hover)] transition-colors"
            >
              <span>{t('hero_services_btn1')}</span>
              <Icon name="arrow_forward" className="text-sm" />
            </Link>
          </div>
        </header>

        {/* Architectural Gallery Stage */}
        <div className="pt-10 pb-4">
          <div className="atelier-artwork-frame aspect-[16/9] md:aspect-[21/8] bg-[var(--ag-bg-elevated)] overflow-hidden relative group">
            <img
              src="/uploads/car-15-mercedes-s580.jpg"
              alt="AutoRaten Atelier"
              className="atelier-artwork-img w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.02]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent pointer-events-none" />
            <div className="absolute bottom-5 left-6 right-6 flex items-end justify-between text-[#F7F5F0]">
              <span className="text-[10px] uppercase tracking-[0.24em] text-[#C8B28E]">
                AutoRaten · Atelier Standards
              </span>
              <span className="hidden sm:inline text-[10px] uppercase tracking-[0.2em] text-[#F7F5F0]/80">
                {t('services_subtitle')}
              </span>
            </div>
          </div>
        </div>

        {/* Services Editorial 3x2 Grid */}
        <section className="py-20 border-b border-[var(--ag-border)]">
          <div className="mb-12 flex flex-col md:flex-row md:items-end justify-between gap-4">
            <h2 className="font-editorial text-4xl sm:text-5xl text-[var(--ag-ink)]">{t('services_title')}</h2>
            <p className="text-sm text-[var(--ag-muted)] max-w-md">{t('services_desc')}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-t border-l border-[var(--ag-border)]">
            {services.map((srv) => (
              <div
                key={srv.num}
                onMouseEnter={playHover}
                className="p-8 sm:p-10 bg-[var(--ag-surface)]/80 hover:bg-[var(--ag-surface)] transition-colors border-r border-b border-[var(--ag-border)] flex flex-col justify-between min-h-[250px]"
              >
                <span className="text-[11px] uppercase tracking-[0.22em] text-[var(--ag-accent)] font-medium">
                  {srv.num}
                </span>
                <div className="mt-10 space-y-3">
                  <h3 className="font-editorial text-2xl sm:text-3xl text-[var(--ag-ink)]">{srv.title}</h3>
                  <p className="text-sm text-[var(--ag-muted)] leading-relaxed">{srv.desc}</p>
                </div>
              </div>
            ))}

            {/* 6th Cell: Obsidian Concierge Invitation (completes the 3x2 grid) */}
            <Link
              to="/"
              onClick={() => playNavigate()}
              onMouseEnter={playHover}
              data-cursor={t('cursor_inspect')}
              className="p-8 sm:p-10 bg-[#111110] text-[#F7F5F0] border-r border-b border-[var(--ag-border)] flex flex-col justify-between min-h-[250px] group"
            >
              <span className="text-[11px] uppercase tracking-[0.22em] text-[#C8B28E] font-medium">
                {t('srv6_label')}
              </span>
              <div className="mt-8 space-y-4">
                <h3 className="font-editorial text-2xl sm:text-3xl text-[#F7F5F0] group-hover:text-[#C8B28E] transition-colors">
                  {t('srv6_title')}
                </h3>
                <p className="text-sm text-[#D6D1C7]/85 leading-relaxed">{t('srv6_desc')}</p>
                <span className="inline-flex items-center gap-2 pt-2 text-[11px] uppercase tracking-[0.2em] text-[#C8B28E]">
                  <span>{t('srv6_cta')}</span>
                  <Icon name="arrow_forward" className="text-[15px] transition-transform duration-300 group-hover:translate-x-1" />
                </span>
              </div>
            </Link>
          </div>
        </section>

        {/* Process */}
        <section className="py-20 border-b border-[var(--ag-border)]">
          <div className="mb-14">
            <p className="text-[11px] uppercase tracking-[0.22em] text-[var(--ag-accent)] mb-3">{t('services_process_label')}</p>
            <h2 className="font-editorial text-4xl sm:text-5xl text-[var(--ag-ink)] mb-3">{t('process_title')}</h2>
            <p className="text-sm text-[var(--ag-muted)] max-w-xl">{t('process_desc')}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-8">
            {steps.map((step) => (
              <div key={step.num} className="pt-6 border-t border-[var(--ag-border-strong)] space-y-3">
                <span className="font-editorial text-3xl text-[var(--ag-accent)]">{step.num}</span>
                <h3 className="text-xs uppercase tracking-[0.16em] font-medium text-[var(--ag-ink)]">
                  {step.title}
                </h3>
                <p className="text-sm text-[var(--ag-muted)] leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Why Us & Metrics */}
        <section className="pt-20 grid grid-cols-1 lg:grid-cols-12 gap-14 items-start">
          <div className="lg:col-span-6 space-y-8">
            <h2 className="font-editorial text-4xl sm:text-5xl text-[var(--ag-ink)]">{t('why_us_title')}</h2>
            <div className="divide-y divide-[var(--ag-border)]">
              {[
                { title: t('why1_title'), desc: t('why1_desc') },
                { title: t('why2_title'), desc: t('why2_desc') },
                { title: t('why3_title'), desc: t('why3_desc') },
              ].map((w, idx) => (
                <div key={idx} className="py-6 first:pt-0 space-y-2">
                  <h3 className="text-xs uppercase tracking-[0.18em] font-medium text-[var(--ag-ink)]">
                    {w.title}
                  </h3>
                  <p className="text-sm text-[var(--ag-muted)] leading-relaxed">{w.desc}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-2 border-t border-l border-[var(--ag-border)]">
            {[
              { val: t('stat1_val'), lbl: t('stat1_lbl') },
              { val: t('stat2_val'), lbl: t('stat2_lbl') },
              { val: t('stat3_val'), lbl: t('stat3_lbl') },
              { val: '100%', lbl: t('stat4_lbl') },
            ].map((s, idx) => (
              <div
                key={idx}
                className="p-8 sm:p-10 bg-[var(--ag-surface)] border-r border-b border-[var(--ag-border)] flex flex-col justify-between min-h-[180px]"
              >
                <span className="font-editorial text-4xl sm:text-5xl text-[var(--ag-ink)] tabular-nums">
                  {s.val}
                </span>
                <span className="text-[11px] uppercase tracking-[0.16em] text-[var(--ag-muted)] mt-6">
                  {s.lbl}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
