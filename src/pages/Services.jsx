import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../LanguageContext';

export default function Services() {
  const { t } = useLanguage();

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
    <div className="bg-[#F7F5F0] text-[#111110] pt-28 pb-24 min-h-screen">
      <div className="max-w-7xl mx-auto px-6 md:px-10">
        {/* Hero */}
        <header className="pb-16 border-b border-[#E5E1D8] flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <div>
            <p className="text-[11px] uppercase tracking-[0.24em] text-[#8F754F] font-medium mb-4">
              {t('hero_services_subtitle')}
            </p>
            <h1 className="font-editorial text-5xl sm:text-6xl md:text-7xl font-normal text-[#111110] leading-[1.04] max-w-3xl">
              {t('hero_services_title')}
            </h1>
          </div>
          <div className="lg:max-w-sm space-y-6">
            <p className="text-sm md:text-[15px] text-[#6B6860] leading-relaxed">
              {t('hero_services_desc')}
            </p>
            <Link
              to="/"
              className="inline-flex items-center gap-2 bg-[#111110] text-[#F7F5F0] px-7 py-3.5 text-[11px] uppercase tracking-[0.2em] hover:bg-[#2A2926] transition-colors"
            >
              <span>{t('hero_services_btn1')}</span>
              <span className="material-symbols-outlined text-sm">arrow_forward</span>
            </Link>
          </div>
        </header>

        {/* Services Editorial Grid */}
        <section className="py-20 border-b border-[#E5E1D8]">
          <div className="mb-12 flex flex-col md:flex-row md:items-end justify-between gap-4">
            <h2 className="font-editorial text-4xl sm:text-5xl text-[#111110]">{t('services_title')}</h2>
            <p className="text-sm text-[#6B6860] max-w-md">{t('services_desc')}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-t border-l border-[#E5E1D8]">
            {services.map((srv) => (
              <div
                key={srv.num}
                className="p-8 sm:p-10 bg-white/75 hover:bg-white transition-colors border-r border-b border-[#E5E1D8] flex flex-col justify-between min-h-[240px]"
              >
                <span className="text-[11px] uppercase tracking-[0.22em] text-[#8F754F] font-medium">
                  {srv.num}
                </span>
                <div className="mt-10 space-y-3">
                  <h3 className="font-editorial text-2xl sm:text-3xl text-[#111110]">{srv.title}</h3>
                  <p className="text-sm text-[#6B6860] leading-relaxed">{srv.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Process */}
        <section className="py-20 border-b border-[#E5E1D8]">
          <div className="mb-14">
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#8F754F] mb-3">{t('services_process_label')}</p>
            <h2 className="font-editorial text-4xl sm:text-5xl text-[#111110] mb-3">{t('process_title')}</h2>
            <p className="text-sm text-[#6B6860] max-w-xl">{t('process_desc')}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-8">
            {steps.map((step) => (
              <div key={step.num} className="pt-6 border-t border-[#111110]/20 space-y-3">
                <span className="font-editorial text-3xl text-[#8F754F]">{step.num}</span>
                <h3 className="text-xs uppercase tracking-[0.16em] font-medium text-[#111110]">
                  {step.title}
                </h3>
                <p className="text-sm text-[#6B6860] leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Why Us & Metrics */}
        <section className="pt-20 grid grid-cols-1 lg:grid-cols-12 gap-14 items-start">
          <div className="lg:col-span-6 space-y-8">
            <h2 className="font-editorial text-4xl sm:text-5xl text-[#111110]">{t('why_us_title')}</h2>
            <div className="divide-y divide-[#E5E1D8]">
              {[
                { title: t('why1_title'), desc: t('why1_desc') },
                { title: t('why2_title'), desc: t('why2_desc') },
                { title: t('why3_title'), desc: t('why3_desc') },
              ].map((w, idx) => (
                <div key={idx} className="py-6 first:pt-0 space-y-2">
                  <h3 className="text-xs uppercase tracking-[0.18em] font-medium text-[#111110]">
                    {w.title}
                  </h3>
                  <p className="text-sm text-[#6B6860] leading-relaxed">{w.desc}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-2 border-t border-l border-[#E5E1D8]">
            {[
              { val: t('stat1_val'), lbl: t('stat1_lbl') },
              { val: t('stat2_val'), lbl: t('stat2_lbl') },
              { val: t('stat3_val'), lbl: t('stat3_lbl') },
              { val: '100%', lbl: t('stat4_lbl') },
            ].map((s, idx) => (
              <div
                key={idx}
                className="p-8 sm:p-10 bg-white border-r border-b border-[#E5E1D8] flex flex-col justify-between min-h-[180px]"
              >
                <span className="font-editorial text-4xl sm:text-5xl text-[#111110] tabular-nums">
                  {s.val}
                </span>
                <span className="text-[11px] uppercase tracking-[0.16em] text-[#6B6860] mt-6">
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
