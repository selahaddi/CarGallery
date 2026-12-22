import { useEffect, useState, useRef, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import { Loader2, ArrowLeft } from 'lucide-react';
import { useLanguage, useTranslatedContent } from '../LanguageContext';
import { useAtelier } from '../AtelierContext';
import { Helmet } from 'react-helmet-async';
import SeoAlternates from '../components/SeoAlternates';
import Toast from '../components/Toast';
import Icon from '../components/Icon';

export default function ContentDetail() {
  const { slug } = useParams();
  const [content, setContent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIdx, setLightboxIdx] = useState(0);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [panPosition, setPanPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0 });
  const panStart = useRef({ x: 0, y: 0 });
  const activePointers = useRef(new Map());
  const pinchStart = useRef(null); // { distance, zoom }
  const gestureMoved = useRef(false);

  const [formData, setFormData] = useState({ name: '', email: '', phone: '', website: '', consent: false });
  const [toast, setToast] = useState(null);
  const closeToast = useCallback(() => setToast(null), []);
  const { language, t, formatPrice } = useLanguage();
  const { playDetent, playSwitch, playChime, playShutter, playTap, playSuccess } = useAtelier();

  // Tam ekran fotoğraf hareketleri: yakınken sürükle, iki parmakla yakınlaştır, parmakla kaydırarak geç
  const clampPan = (el, pos, zoom) => {
    const maxX = (el.offsetWidth * (zoom - 1)) / 2;
    const maxY = (el.offsetHeight * (zoom - 1)) / 2;
    return {
      x: Math.max(-maxX, Math.min(maxX, pos.x)),
      y: Math.max(-maxY, Math.min(maxY, pos.y)),
    };
  };

  const pointerDistance = () => {
    const [a, b] = [...activePointers.current.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };

  const handleLightboxPointerDown = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (e.isPrimary) {
      activePointers.current.clear();
      pinchStart.current = null;
      gestureMoved.current = false;
    }
    if (activePointers.current.size >= 2) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    activePointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    setIsDragging(true);

    if (activePointers.current.size === 2) {
      gestureMoved.current = true;
      pinchStart.current = { distance: Math.max(1, pointerDistance()), zoom: zoomLevel };
    } else {
      dragStart.current = { x: e.clientX, y: e.clientY };
      panStart.current = { ...panPosition };
    }
  };

  const handleLightboxPointerMove = (e) => {
    if (!activePointers.current.has(e.pointerId)) return;
    activePointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pinchStart.current) {
      if (activePointers.current.size < 2) return;
      const { distance, zoom } = pinchStart.current;
      const nextZoom = Math.max(1, Math.min(3, zoom * (pointerDistance() / distance)));
      setZoomLevel(nextZoom);
      setPanPosition(clampPan(e.currentTarget, panPosition, nextZoom));
      return;
    }

    const dx = e.clientX - dragStart.current.x;
    const dy = e.clientY - dragStart.current.y;
    if (Math.hypot(dx, dy) > 8) gestureMoved.current = true;
    if (zoomLevel > 1) {
      setPanPosition(
        clampPan(e.currentTarget, { x: panStart.current.x + dx, y: panStart.current.y + dy }, zoomLevel)
      );
    }
  };

  const handleLightboxPointerEnd = (e, imageCount) => {
    if (!activePointers.current.delete(e.pointerId)) return;
    if (activePointers.current.size > 0) return; // kalan parmak yeni bir hareket başlatmaz
    setIsDragging(false);
    const wasPinch = pinchStart.current !== null;
    pinchStart.current = null;
    if (wasPinch || e.type === 'pointercancel' || e.pointerType === 'mouse' || zoomLevel > 1 || imageCount < 2) return;

    const dx = e.clientX - dragStart.current.x;
    const dy = e.clientY - dragStart.current.y;
    if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    const step = dx < 0 ? 1 : -1;
    playDetent(step > 0 ? 0.7 : 0.3);
    setLightboxIdx((prev) => (prev + step + imageCount) % imageCount);
    setPanPosition({ x: 0, y: 0 });
  };
  // Mobilde alttaki sabit "Teklif iste" çubuğu footer'ın son satırlarını kapatmasın
  useEffect(() => {
    document.body.classList.add('has-mobile-cta');
    return () => document.body.classList.remove('has-mobile-cta');
  }, []);

  const translatedContent = useTranslatedContent(content);
  const displayContent = translatedContent || content;

  const formatNumber = (num) => {
    if (num === null || num === undefined) return '';
    const parsed = parseFloat(num);
    if (isNaN(parsed)) return num;
    const localeMap = { tr: 'tr-TR', en: 'en-IE', de: 'de-DE', fr: 'fr-FR' };
    return parsed.toLocaleString(localeMap[language] || 'de-DE');
  };

  const [downPayment, setDownPayment] = useState(0);
  const [termMonths, setTermMonths] = useState(48);
  const [monthlyRate, setMonthlyRate] = useState(0);

  const FIN_LIMITS = {
    minDownRatio: 0.1,
    maxDownRatio: 0.8,
    minInterest: 0,
    maxInterest: 25,
    baseTerms: [6, 12, 18, 24, 36, 48, 60, 72, 84, 96, 120],
  };

  const getTermBounds = (item = content) => {
    const min = Math.max(1, parseInt(item?.min_term_months, 10) || 12);
    const max = Math.min(120, Math.max(min, parseInt(item?.max_term_months, 10) || 72));
    const options = FIN_LIMITS.baseTerms.filter((t) => t >= min && t <= max);
    if (!options.includes(min)) options.unshift(min);
    if (!options.includes(max)) options.push(max);
    return { min, max, options: Array.from(new Set(options)).sort((a, b) => a - b) };
  };

  const getDownPaymentBounds = (priceVal) => {
    const price = parseFloat(priceVal || 0);
    if (price <= 0) return { min: 0, max: 0 };
    const min = Math.max(0, Math.round((price * FIN_LIMITS.minDownRatio) / 500) * 500);
    const max = Math.max(min, Math.round((price * FIN_LIMITS.maxDownRatio) / 500) * 500);
    return { min, max };
  };

  const calculateMonthlyRate = (downVal, termVal, item = content) => {
    if (!item) return 0;
    const price = parseFloat(item.price || 0);
    const rawRate = parseFloat(item.interest_rate || 3.8);
    const interestRate = Math.min(FIN_LIMITS.maxInterest, Math.max(FIN_LIMITS.minInterest, isNaN(rawRate) ? 3.8 : rawRate));
    const termBounds = getTermBounds(item);
    const safeTerm = Math.min(termBounds.max, Math.max(termBounds.min, parseInt(termVal, 10) || termBounds.min));
    const { min, max } = getDownPaymentBounds(price);
    const safeDown = Math.min(max, Math.max(min, parseFloat(downVal) || 0));
    const principal = price - safeDown;
    if (principal <= 0) return 0;

    const monthlyInt = (interestRate / 100) / 12;
    let payment = 0;
    if (monthlyInt > 0) {
      payment = (principal * monthlyInt * Math.pow(1 + monthlyInt, safeTerm)) / (Math.pow(1 + monthlyInt, safeTerm) - 1);
    } else {
      payment = principal / safeTerm;
    }
    return Math.round(payment);
  };

  useEffect(() => {
    if (content) {
      const price = parseFloat(content.price || 0);
      const { min, max } = getDownPaymentBounds(price);
      const initialDown = Math.min(max, Math.max(min, parseFloat(content.down_payment) || min));
      const termBounds = getTermBounds(content);
      const rawTerm = parseInt(content.term_months, 10) || 48;
      const initialTerm = termBounds.options.reduce((prev, curr) =>
        Math.abs(curr - rawTerm) < Math.abs(prev - rawTerm) ? curr : prev
      );
      setDownPayment(initialDown);
      setTermMonths(initialTerm);
      setMonthlyRate(calculateMonthlyRate(initialDown, initialTerm, content));
    }
  }, [content]);

  const handleDownPaymentChange = (val) => {
    const { min, max } = getDownPaymentBounds(content?.price);
    const clamped = Math.min(max, Math.max(min, parseFloat(val) || min));
    if (clamped !== downPayment) {
      const ratio = max > min ? (clamped - min) / (max - min) : 0.5;
      playDetent(ratio);
    }
    setDownPayment(clamped);
    setMonthlyRate(calculateMonthlyRate(clamped, termMonths));
  };

  const handleTermChange = (val) => {
    const termBounds = getTermBounds(content);
    const clamped = Math.min(termBounds.max, Math.max(termBounds.min, parseInt(val, 10) || termBounds.min));
    if (clamped !== termMonths) {
      playSwitch(clamped > termMonths);
    }
    setTermMonths(clamped);
    setMonthlyRate(calculateMonthlyRate(downPayment, clamped));
  };

  const termBounds = getTermBounds(content);
  const downBounds = getDownPaymentBounds(content?.price);
  const downPercent = content?.price > 0 ? Math.round((downPayment / parseFloat(content.price)) * 100) : 0;

  useEffect(() => {
    let cancelled = false;
    setActiveImageIdx(0);
    setError(null);

    const fetchContent = async () => {
      if (!slug) {
        setError(t('detail_invalid_link'));
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        let query = supabase.from('contents').select('*');

        if (typeof slug === 'string' && (slug.match(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i) || /^\d+$/.test(slug))) {
          query = query.eq('id', slug);
        } else {
          query = query.eq('slug', slug);
        }

        const { data, error: fetchError } = await query.single();
        if (cancelled) return;
        if (fetchError) throw fetchError;
        setContent(data);
      } catch (err) {
        if (cancelled) return;
        console.error(err);
        setError(t('detail_not_found'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchContent();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- yalnızca slug değişince yeniden yükle
  }, [slug]);

  const handleRequest = async (e) => {
    e.preventDefault();

    // Temel doğrulama (sunucu da aynı kuralları uygular)
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!formData.name.trim()) {
      setToast({ tone: 'error', title: t('toast_error_title'), message: t('form_invalid_name') });
      return;
    }
    if (!emailRegex.test(formData.email)) {
      setToast({ tone: 'error', title: t('toast_error_title'), message: t('form_invalid_email') });
      return;
    }
    if (formData.phone.replace(/\D/g, '').length < 10) {
      setToast({ tone: 'error', title: t('toast_error_title'), message: t('form_invalid_phone') });
      return;
    }
    if (!formData.consent) {
      setToast({ tone: 'error', title: t('toast_error_title'), message: t('form_invalid_consent') });
      return;
    }

    setIsSubmitting(true);
    try {
      const { website, consent, ...customer } = formData;
      const payload = {
        website, // bot tuzağı: insanlar bu alanı göremez, boş kalmalı
        consent, // DSGVO: Datenschutz onayı (sunucu da kontrol eder)
        customer: { ...customer, language },
        car: {
          ...content,
          down_payment: downPayment,
          term_months: termMonths,
          monthly_rate: monthlyRate
        }
      };

      const response = await fetch('/api/generate-offer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (response.status === 429) {
        setToast({ tone: 'error', title: t('toast_error_title'), message: t('offer_rate_limited') });
        return;
      }

      if (!response.ok) {
        const errorText = await response.text();
        console.error('API Error:', response.status, errorText);
        throw new Error(`API failed: ${response.status}`);
      }

      const result = await response.json().catch(() => ({}));

      // Sunucunun döndürdüğü PDF teklifini otomatik indir
      let downloaded = false;
      if (result?.pdfBase64) {
        try {
          const byteChars = atob(result.pdfBase64);
          const byteNums = new Array(byteChars.length);
          for (let i = 0; i < byteChars.length; i++) {
            byteNums[i] = byteChars.charCodeAt(i);
          }
          const blob = new Blob([new Uint8Array(byteNums)], { type: 'application/pdf' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = result.filename || 'AutoRaten-Angebot.pdf';
          a.style.display = 'none';
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          setTimeout(() => URL.revokeObjectURL(url), 10000);
          downloaded = true;
        } catch (dlErr) {
          console.warn('PDF download failed:', dlErr);
        }
      }

      // Not: Teklif kaydı /api/generate-offer tarafından sunucuda yapılır;
      // burada tekrar eklemek çift kayda yol açıyordu.

      playSuccess();
      setIsModalOpen(false);
      setFormData({ name: '', email: '', phone: '', website: '', consent: false });
      setToast({
        tone: 'success',
        title: t('toast_success_title'),
        message: result?.emailSent
          ? t('detail_success_alert')
          : downloaded
          ? `${t('offer_pdf_downloaded')} ${t('detail_success_alert')}`
          : t('detail_success_alert'),
      });
    } catch (err) {
      console.error('Form Submit Error:', err);
      setToast({
        tone: 'error',
        title: t('toast_error_title'),
        message: `${t('detail_error_alert')} ${t('offer_error_retry')}`,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] pt-20">
        <Loader2 className="w-12 h-12 animate-spin text-primary mb-4" />
        <p className="text-secondary font-medium">{t('detail_loading')}</p>
      </div>
    );
  }

  if (error || !content) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-32 text-center">
        <h2 className="text-2xl font-bold text-primary mb-4">{error || t('detail_not_found')}</h2>
        <Link to="/" className="text-accent-indigo hover:underline flex items-center justify-center font-label-caps">
          <ArrowLeft className="w-4 h-4 mr-2" />
          {t('detail_back')}
        </Link>
      </div>
    );
  }

  const imageUrl = content.image_url || (content.images && content.images.length > 0 ? content.images[0] : '/placeholder-car.svg');
  const galleryImages = (content.images && Array.isArray(content.images) && content.images.length > 0) ? content.images : [imageUrl].filter(Boolean);
  const mainImage = galleryImages[activeImageIdx] || imageUrl;

  // SEO: arama sonuçları ve sosyal paylaşım için açıklama, mutlak görsel URL'si ve yapılandırılmış veri
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const toAbsolute = (u) => {
    const v = String(u || '').trim();
    if (!v) return '';
    return /^https?:\/\//.test(v) ? v : `${origin}${v.startsWith('/') ? '' : '/'}${v}`;
  };
  const absoluteMainImage = toAbsolute(imageUrl);
  const seoDescription = (
    displayContent.summary ||
    [content.title, content.year, content.mileage ? `${content.mileage} km` : null, formatPrice(content.price)]
      .filter(Boolean)
      .join(' · ')
  ).slice(0, 160);
  const vehicleJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Car',
    name: content.title,
    description: displayContent.summary || undefined,
    image: galleryImages.map(toAbsolute).filter(Boolean),
    url: `${origin}/icerik/${content.slug || content.id}`,
    vehicleModelDate: content.year ? String(content.year) : undefined,
    mileageFromOdometer: content.mileage
      ? { '@type': 'QuantitativeValue', value: Number(content.mileage), unitCode: 'KMT' }
      : undefined,
    category: content.category || undefined,
    offers: content.price
      ? {
          '@type': 'Offer',
          price: Number(content.price),
          priceCurrency: 'EUR',
          availability: content.status === false ? 'https://schema.org/SoldOut' : 'https://schema.org/InStock',
          seller: { '@type': 'AutoDealer', name: 'AutoRaten' },
        }
      : undefined,
  };

  return (
    <>
      <Helmet htmlAttributes={{ lang: language }}>
        <title>{`${content.title}${content.year ? ` (${content.year})` : ''} — ${formatPrice(content.price)} | AutoRaten`}</title>
        <meta name="description" content={seoDescription} />
        <meta property="og:type" content="product" />
        <meta property="og:title" content={`${content.title} | AutoRaten`} />
        <meta property="og:description" content={seoDescription} />
        <meta property="og:image" content={absoluteMainImage} />
        <meta name="twitter:card" content="summary_large_image" />
        <script type="application/ld+json">{JSON.stringify(vehicleJsonLd)}</script>
      </Helmet>
      <SeoAlternates path={`/icerik/${content.slug || content.id}`} />
      <Toast toast={toast} onClose={closeToast} />
      <div className="pt-20 min-h-screen pb-28 md:pb-20 bg-[var(--ag-bg)] text-[var(--ag-ink)] transition-colors duration-500">
        {/* Editorial Header & Gallery Stage */}
        <section className="max-w-7xl mx-auto px-6 md:px-10 pt-8 md:pt-12">
          <Link
            to="/"
            onClick={() => playSwitch(false)}
            className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-[var(--ag-muted)] hover:text-[var(--ag-ink)] transition-colors mb-8"
          >
            <Icon name="arrow_back" className="text-[15px]" />
            <span>{t('detail_back')}</span>
          </Link>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[var(--ag-border)]">
            <div>
              {displayContent.category && (
                <p className="text-[11px] uppercase tracking-[0.22em] text-[var(--ag-accent)] font-medium mb-3">
                  {displayContent.category}
                </p>
              )}
              <h1 className="font-editorial text-4xl sm:text-5xl md:text-6xl font-normal text-[var(--ag-ink)] leading-[1.06] tracking-[-0.02em]">
                {content.title}
              </h1>
            </div>
            {content.price && (
              <div className="lg:text-right">
                <p className="text-[11px] uppercase tracking-[0.18em] text-[var(--ag-muted)] mb-1">
                  {t('detail_price')}
                </p>
                <p className="font-editorial text-3xl sm:text-4xl text-[var(--ag-ink)] tabular-nums">
                  {formatPrice(content.price)}
                </p>
              </div>
            )}
          </div>

          {/* Main Stage Photograph */}
          <div
            data-cursor={t('cursor_zoom')}
            className="atelier-artwork-stage atelier-artwork-frame mt-8 bg-[var(--ag-bg-elevated)] relative aspect-[16/10] md:aspect-[21/10] overflow-hidden group cursor-zoom-in"
          >
            <img
              src={mainImage}
              alt={content.title}
              onClick={() => {
                playShutter(true);
                setLightboxIdx(activeImageIdx);
                setZoomLevel(1);
                setPanPosition({ x: 0, y: 0 });
                setLightboxOpen(true);
              }}
              className="atelier-artwork-img w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.02]"
            />
            <button
              type="button"
              onClick={() => {
                playShutter(true);
                setLightboxIdx(activeImageIdx);
                setZoomLevel(1);
                setPanPosition({ x: 0, y: 0 });
                setLightboxOpen(true);
              }}
              className="absolute bottom-5 right-5 bg-[#111110]/80 hover:bg-[#111110] text-[#F7F5F0] px-4 py-2 text-[10px] uppercase tracking-[0.2em] backdrop-blur-sm transition-colors"
            >
              {activeImageIdx + 1} / {galleryImages.length} · {t('detail_fullscreen')}
            </button>
          </div>

          {/* All Gallery Thumbnails */}
          {galleryImages.length > 1 && (
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-3 mt-3">
              {galleryImages.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    playDetent(idx / Math.max(1, galleryImages.length - 1));
                    setActiveImageIdx(idx);
                  }}
                  className={`relative aspect-[16/10] overflow-hidden bg-[var(--ag-bg-elevated)] transition-all border ${
                    idx === activeImageIdx
                      ? 'border-[var(--ag-ink)] opacity-100'
                      : 'border-transparent opacity-60 hover:opacity-100'
                  }`}
                >
                  <img src={img} alt={`${content.title} ${idx + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Main Content Grid */}
        <div className="max-w-7xl mx-auto px-6 md:px-10 grid grid-cols-1 lg:grid-cols-12 gap-12 pt-14">
          {/* Left Column: Specs & Editorial Description */}
          <div className="lg:col-span-7 space-y-12">
            {/* Key Specs Hairline Grid */}
            <div className="grid grid-cols-3 border-y border-[var(--ag-border)] divide-x divide-[var(--ag-border)] bg-[var(--ag-surface)]/70">
              <div className="py-6 px-4 sm:px-6">
                <p className="text-[10px] uppercase tracking-[0.18em] text-[var(--ag-muted)] mb-1.5">
                  {t('detail_first_reg')}
                </p>
                <p className="font-editorial text-2xl sm:text-3xl text-[var(--ag-ink)] tabular-nums">
                  {content.year || '—'}
                </p>
              </div>
              <div className="py-6 px-4 sm:px-6">
                <p className="text-[10px] uppercase tracking-[0.18em] text-[var(--ag-muted)] mb-1.5">
                  {t('detail_mileage')}
                </p>
                <p className="font-editorial text-2xl sm:text-3xl text-[var(--ag-ink)] tabular-nums">
                  {content.mileage ? `${formatNumber(content.mileage)} km` : '—'}
                </p>
              </div>
              <div className="py-6 px-4 sm:px-6">
                <p className="text-[10px] uppercase tracking-[0.18em] text-[var(--ag-muted)] mb-1.5">
                  {t('detail_gear')}
                </p>
                <p className="font-editorial text-2xl sm:text-3xl text-[var(--ag-ink)]">
                  {t('detail_automatic')}
                </p>
              </div>
            </div>

            {/* Description */}
            <div className="space-y-5">
              <p className="text-[11px] uppercase tracking-[0.2em] text-[var(--ag-accent)] font-medium">
                {t('detail_description')}
              </p>
              <p className="text-[15px] text-[var(--ag-ink-soft)] leading-[1.8] whitespace-pre-wrap">
                {displayContent.body || displayContent.summary || t('detail_no_desc')}
              </p>
            </div>

            {/* Features */}
            {displayContent.features && Array.isArray(displayContent.features) && displayContent.features.length > 0 && (
              <div className="pt-8 border-t border-[var(--ag-border)] space-y-5">
                <p className="text-[11px] uppercase tracking-[0.2em] text-[var(--ag-accent)] font-medium">
                  {t('detail_highlights')}
                </p>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-y-3 gap-x-8">
                  {displayContent.features.map((feature, idx) => (
                    <li key={idx} className="flex items-center gap-3 text-sm text-[var(--ag-ink)] pb-2.5 border-b border-[var(--ag-border)]/70">
                      <span className="w-1.5 h-1.5 rounded-full bg-[var(--ag-accent)] shrink-0"></span>
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Tags */}
            {displayContent.tags && Array.isArray(displayContent.tags) && displayContent.tags.length > 0 && (
              <div className="pt-4 flex flex-wrap gap-2">
                {displayContent.tags.map((tag, idx) => (
                  <span
                    key={idx}
                    className="border border-[var(--ag-border-strong)] bg-[var(--ag-surface)] text-[var(--ag-muted)] text-[11px] uppercase tracking-[0.14em] px-3.5 py-1.5"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Right Column: Financing Atelier */}
          <div className="lg:col-span-5">
            <div className="bg-[var(--ag-surface)] border border-[var(--ag-border)] p-7 sm:p-9 lg:sticky lg:top-28 transition-colors">
              <p className="text-[11px] uppercase tracking-[0.22em] text-[var(--ag-accent)] font-medium mb-2">
                {t('detail_finance_plan')}
              </p>
              <h2 className="font-editorial text-3xl text-[var(--ag-ink)] mb-8">
                {t('detail_fin_details')}
              </h2>

              <div className="space-y-6">
                <div className="flex justify-between items-baseline border-b border-[var(--ag-border)] pb-4">
                  <span className="text-[11px] uppercase tracking-[0.16em] text-[var(--ag-muted)]">
                    {t('detail_price')}
                  </span>
                  <span className="font-editorial text-3xl text-[var(--ag-ink)] tabular-nums">
                    {content.price ? formatPrice(content.price) : '—'}
                  </span>
                </div>

                {parseFloat(content.price) > 0 ? (
                  <>
                    <div className="space-y-6 pt-1">
                      <div>
                        <div className="flex justify-between text-[11px] uppercase tracking-[0.15em] text-[var(--ag-muted)] mb-3">
                          <span>{t('detail_down_payment')}</span>
                          <span className="text-[var(--ag-ink)] font-medium tabular-nums">
                            {formatPrice(downPayment)} ({downPercent}%)
                          </span>
                        </div>
                        <input
                          type="range"
                          min={downBounds.min}
                          max={downBounds.max}
                          step={500}
                          value={downPayment}
                          onChange={(e) => handleDownPaymentChange(parseFloat(e.target.value))}
                          className="w-full h-1 bg-[var(--ag-border-strong)] appearance-none cursor-pointer accent-[var(--ag-accent)]"
                        />
                        <div className="flex justify-between text-[10px] tracking-[0.06em] text-[var(--ag-muted)] mt-2 tabular-nums">
                          <span>Min 10% ({formatPrice(downBounds.min)})</span>
                          <span>Max 80% ({formatPrice(downBounds.max)})</span>
                        </div>
                      </div>

                      <div>
                        <div className="flex justify-between text-[11px] uppercase tracking-[0.15em] text-[var(--ag-muted)] mb-3">
                          <span>{t('detail_term')}</span>
                          <span className="text-[var(--ag-ink)] font-medium tabular-nums">
                            {termMonths} {t('card_months')}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {termBounds.options.map((term) => (
                            <button
                              key={term}
                              type="button"
                              onClick={() => handleTermChange(term)}
                              className={`flex-1 min-w-[44px] py-2 text-xs tabular-nums transition-colors border ${
                                termMonths === term
                                  ? 'bg-[var(--ag-btn-bg)] text-[var(--ag-btn-ink)] border-[var(--ag-btn-bg)]'
                                  : 'bg-[var(--ag-bg)] text-[var(--ag-muted)] border-[var(--ag-border)] hover:border-[var(--ag-ink)] hover:text-[var(--ag-ink)]'
                              }`}
                            >
                              {term}
                            </button>
                          ))}
                        </div>
                        <p className="text-[10px] tracking-[0.06em] text-[var(--ag-muted)] mt-2 tabular-nums">
                          {termBounds.min} – {termBounds.max} {t('card_months')}
                        </p>
                      </div>
                    </div>

                    {/* Obsidian Summary Card */}
                    <div className="bg-[#111110] border border-[var(--ag-border)] text-[#F7F5F0] p-7">
                      <p className="text-[10px] uppercase tracking-[0.2em] text-[#C8B28E] mb-2">
                        {t('detail_monthly_rate')}
                      </p>
                      <div className="flex items-baseline gap-2">
                        <span className="font-editorial text-5xl text-[#F7F5F0] tabular-nums">
                          {formatPrice(monthlyRate)}
                        </span>
                        <span className="text-xs uppercase tracking-[0.14em] text-[#F7F5F0]/65">
                          / {t('per_month')}
                        </span>
                      </div>
                      <div className="mt-6 pt-4 border-t border-white/15 space-y-2 text-xs text-[#F7F5F0]/75 tabular-nums">
                        <div className="flex justify-between">
                          <span>{t('detail_interest_rate')}</span>
                          <span>%{content.interest_rate || '3.8'}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>{t('detail_total_interest')}</span>
                          <span>
                            {formatPrice(Math.max(0, monthlyRate * termMonths - (parseFloat(content.price) - downPayment)))}
                          </span>
                        </div>
                        <div className="flex justify-between pt-2 border-t border-white/10 text-[#F7F5F0] font-medium">
                          <span>{t('detail_total_cost')}</span>
                          <span>{formatPrice(monthlyRate * termMonths + downPayment)}</span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          playChime();
                          setIsModalOpen(true);
                        }}
                        className="w-full bg-[var(--ag-btn-bg)] hover:bg-[var(--ag-btn-hover)] text-[var(--ag-btn-ink)] py-4 text-[11px] uppercase tracking-[0.22em] transition-colors"
                      >
                        {t('detail_request_btn')}
                      </button>
                      <p className="text-center text-xs text-[var(--ag-muted)]">{t('detail_included_services')}</p>
                    </div>
                  </>
                ) : (
                  <div className="space-y-4 pt-2">
                    <div className="bg-[var(--ag-bg)] p-6 border border-[var(--ag-border)] text-center text-[var(--ag-muted)] text-xs uppercase tracking-[0.16em]">
                      {t('detail_price_on_request')}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        playChime();
                        setIsModalOpen(true);
                      }}
                      className="w-full bg-[var(--ag-btn-bg)] hover:bg-[var(--ag-btn-hover)] text-[var(--ag-btn-ink)] py-4 text-[11px] uppercase tracking-[0.22em] transition-colors"
                    >
                      {t('detail_request_btn')}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Sticky Mobile Action */}
        <div className="md:hidden fixed bottom-0 left-0 w-full p-4 bg-[var(--ag-nav-bg)] backdrop-blur-md border-t border-[var(--ag-border)] z-40">
          <button
            type="button"
            onClick={() => {
              playChime();
              setIsModalOpen(true);
            }}
            className="w-full bg-[var(--ag-btn-bg)] text-[var(--ag-btn-ink)] py-3.5 text-[11px] uppercase tracking-[0.2em]"
          >
            {parseFloat(content.price) > 0
              ? `${t('detail_request_btn')} (${formatPrice(monthlyRate || 0)} / ${t('per_month')})`
              : t('detail_request_btn')}
          </button>
        </div>

        {/* Offer Request Modal */}
        {isModalOpen && (
          // z-[9999]: menü çubuğunun (9999) üstünde, bildirimin (10000) altında. Küçük ekranda form kendi içinde kayar.
          <div className="fixed inset-0 bg-black/65 backdrop-blur-sm z-[9999] flex overflow-y-auto overscroll-contain p-4">
            <div className="m-auto bg-[var(--ag-surface)] max-w-md w-full p-6 sm:p-10 border border-[var(--ag-border)] shadow-2xl relative">
              <button
                type="button"
                onClick={() => {
                  playSwitch(false);
                  setIsModalOpen(false);
                }}
                className="absolute top-6 right-6 text-[var(--ag-muted)] hover:text-[var(--ag-ink)] transition-colors"
                aria-label={t('toast_close')}
              >
                <Icon name="close" className="text-xl" />
              </button>
              <p className="text-[10px] uppercase tracking-[0.22em] text-[var(--ag-accent)] mb-2">
                {t('detail_private_consulting')}
              </p>
              <h2 className="font-editorial text-3xl text-[var(--ag-ink)] mb-2">{t('form_title')}</h2>
              <p className="text-[var(--ag-muted)] text-sm mb-8">{t('form_desc')}</p>

              <form onSubmit={handleRequest} className="space-y-5">
                <div>
                  <label htmlFor="offer-name" className="block text-[11px] uppercase tracking-[0.16em] text-[var(--ag-muted)] mb-2">
                    {t('form_name')}
                  </label>
                  <input
                    id="offer-name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    required
                    value={formData.name}
                    onFocus={playTap}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full bg-[var(--ag-bg)] border border-[var(--ag-border)] px-4 py-3 text-sm text-[var(--ag-ink)] focus:outline-none focus:border-[var(--ag-ink)] transition-colors"
                  />
                </div>
                <div>
                  <label htmlFor="offer-email" className="block text-[11px] uppercase tracking-[0.16em] text-[var(--ag-muted)] mb-2">
                    {t('form_email')}
                  </label>
                  <input
                    id="offer-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={formData.email}
                    onFocus={playTap}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full bg-[var(--ag-bg)] border border-[var(--ag-border)] px-4 py-3 text-sm text-[var(--ag-ink)] focus:outline-none focus:border-[var(--ag-ink)] transition-colors"
                  />
                </div>
                <div>
                  <label htmlFor="offer-phone" className="block text-[11px] uppercase tracking-[0.16em] text-[var(--ag-muted)] mb-2">
                    {t('form_phone')}
                  </label>
                  <input
                    id="offer-phone"
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    required
                    value={formData.phone}
                    onFocus={playTap}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full bg-[var(--ag-bg)] border border-[var(--ag-border)] px-4 py-3 text-sm text-[var(--ag-ink)] focus:outline-none focus:border-[var(--ag-ink)] transition-colors"
                  />
                </div>

                {/* DSGVO onay kutusu: işaretlenmeden form gönderilemez */}
                <div className="flex items-start gap-3 pt-1">
                  <input
                    id="offer-consent"
                    name="consent"
                    type="checkbox"
                    required
                    checked={formData.consent}
                    onChange={(e) => {
                      playTap();
                      setFormData({ ...formData, consent: e.target.checked });
                    }}
                    className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-[var(--ag-ink)]"
                  />
                  <label htmlFor="offer-consent" className="text-xs leading-relaxed text-[var(--ag-muted)] cursor-pointer">
                    {t('form_consent_before')}
                    <a
                      href="/datenschutz"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[var(--ag-ink)] underline underline-offset-2 hover:text-[var(--ag-accent)]"
                    >
                      {t('form_consent_link')}
                    </a>
                    {t('form_consent_after')}
                  </label>
                </div>

                {/* Bot tuzağı: ekranda ve ekran okuyucularda görünmez */}
                <div aria-hidden="true" style={{ position: 'absolute', left: '-10000px', width: 1, height: 1, overflow: 'hidden' }}>
                  <label htmlFor="offer-website">Website</label>
                  <input
                    id="offer-website"
                    name="website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={formData.website}
                    onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                  />
                </div>

                <div className="pt-4 flex gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      playSwitch(false);
                      setIsModalOpen(false);
                    }}
                    className="flex-1 px-4 py-3.5 border border-[var(--ag-border)] text-[var(--ag-ink)] hover:bg-[var(--ag-bg)] transition-colors text-[11px] uppercase tracking-[0.18em]"
                  >
                    {t('form_cancel')}
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex-1 bg-[var(--ag-btn-bg)] text-[var(--ag-btn-ink)] px-4 py-3.5 hover:bg-[var(--ag-btn-hover)] transition-colors text-[11px] uppercase tracking-[0.18em] disabled:opacity-50"
                  >
                    {isSubmitting ? t('detail_sending') : t('form_submit')}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Image Lightbox / Zoom Modal */}
        {lightboxOpen && (
          <div
            className="fixed inset-0 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4"
            style={{ zIndex: 10000 }}
            onClick={(e) => { if (e.target === e.currentTarget) { playShutter(false); setLightboxOpen(false); setZoomLevel(1); setPanPosition({ x: 0, y: 0 }); } }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') { playShutter(false); setLightboxOpen(false); setZoomLevel(1); setPanPosition({ x: 0, y: 0 }); }
              if (e.key === 'ArrowRight') { playDetent(0.7); setLightboxIdx(prev => (prev + 1) % galleryImages.length); setZoomLevel(1); setPanPosition({ x: 0, y: 0 }); }
              if (e.key === 'ArrowLeft') { playDetent(0.3); setLightboxIdx(prev => (prev - 1 + galleryImages.length) % galleryImages.length); setZoomLevel(1); setPanPosition({ x: 0, y: 0 }); }
              if (e.key === '+' || e.key === '=') { playDetent(0.8); setZoomLevel(prev => Math.min(prev + 0.5, 3)); }
              if (e.key === '-') { playDetent(0.2); setZoomLevel(prev => Math.max(prev - 0.5, 1)); }
            }}
            tabIndex={0}
            ref={(el) => el && el.focus()}
          >
            {/* Top Controls */}
            <div className="absolute top-4 right-4 flex items-center gap-2 z-10">
              {/* Zoom Controls */}
              <div className="flex items-center gap-1 bg-black/50 backdrop-blur-md rounded-full px-2 py-1 border border-white/10">
                <button
                  onClick={() => { playDetent(0.25); setZoomLevel(prev => Math.max(prev - 0.5, 1)); setPanPosition({ x: 0, y: 0 }); }}
                  className="w-8 h-8 flex items-center justify-center text-white/80 hover:text-white transition-colors rounded-full hover:bg-white/10"
                  title="Zoom Out"
                >
                  <Icon name="remove" className="text-lg" />
                </button>
                <span className="text-white/70 text-xs font-label-caps min-w-[40px] text-center">{Math.round(zoomLevel * 100)}%</span>
                <button
                  onClick={() => { playDetent(0.75); setZoomLevel(prev => Math.min(prev + 0.5, 3)); }}
                  className="w-8 h-8 flex items-center justify-center text-white/80 hover:text-white transition-colors rounded-full hover:bg-white/10"
                  title="Zoom In"
                >
                  <Icon name="add" className="text-lg" />
                </button>
                {zoomLevel > 1 && (
                  <button
                    onClick={() => { playTap(); setZoomLevel(1); setPanPosition({ x: 0, y: 0 }); }}
                    className="w-8 h-8 flex items-center justify-center text-white/80 hover:text-white transition-colors rounded-full hover:bg-white/10"
                    title="Reset"
                  >
                    <Icon name="fit_screen" className="text-lg" />
                  </button>
                )}
              </div>
              {/* Close */}
              <button
                onClick={() => { playShutter(false); setLightboxOpen(false); setZoomLevel(1); setPanPosition({ x: 0, y: 0 }); }}
                className="w-10 h-10 flex items-center justify-center bg-black/50 backdrop-blur-md text-white/80 hover:text-white rounded-full border border-white/10 hover:bg-white/10 transition-all"
              >
                <Icon name="close" className="" />
              </button>
            </div>

            {/* Image Counter */}
            <div className="absolute top-4 left-4 bg-black/50 backdrop-blur-md rounded-full px-4 py-2 border border-white/10 z-10">
              <span className="text-white/70 text-xs font-label-caps">{lightboxIdx + 1} / {galleryImages.length}</span>
            </div>

            {/* Prev/Next Arrows */}
            {galleryImages.length > 1 && (
              <>
                <button
                  onClick={(e) => { e.stopPropagation(); playDetent(0.3); setLightboxIdx(prev => (prev - 1 + galleryImages.length) % galleryImages.length); setZoomLevel(1); setPanPosition({ x: 0, y: 0 }); }}
                  className="absolute left-4 top-1/2 -translate-y-1/2 w-12 h-12 flex items-center justify-center bg-black/40 backdrop-blur-md text-white/70 hover:text-white rounded-full border border-white/10 hover:bg-white/10 transition-all z-10"
                >
                  <Icon name="chevron_left" className="text-2xl" />
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); playDetent(0.7); setLightboxIdx(prev => (prev + 1) % galleryImages.length); setZoomLevel(1); setPanPosition({ x: 0, y: 0 }); }}
                  className="absolute right-4 top-1/2 -translate-y-1/2 w-12 h-12 flex items-center justify-center bg-black/40 backdrop-blur-md text-white/70 hover:text-white rounded-full border border-white/10 hover:bg-white/10 transition-all z-10"
                >
                  <Icon name="chevron_right" className="text-2xl" />
                </button>
              </>
            )}

            {/* Main Image with Zoom & Pan */}
            <div
              className="relative max-w-[90vw] max-h-[85vh] overflow-hidden select-none touch-none"
              style={{ cursor: zoomLevel > 1 ? (isDragging ? 'grabbing' : 'grab') : 'zoom-in' }}
              onClick={(e) => {
                e.stopPropagation();
                if (!gestureMoved.current && zoomLevel === 1) setZoomLevel(2);
              }}
              onPointerDown={handleLightboxPointerDown}
              onPointerMove={handleLightboxPointerMove}
              onPointerUp={(e) => handleLightboxPointerEnd(e, galleryImages.length)}
              onPointerCancel={(e) => handleLightboxPointerEnd(e, galleryImages.length)}
              onWheel={(e) => {
                e.preventDefault();
                const delta = e.deltaY > 0 ? -0.25 : 0.25;
                const newZoom = Math.max(1, Math.min(3, zoomLevel + delta));
                if (newZoom === 1) setPanPosition({ x: 0, y: 0 });
                setZoomLevel(newZoom);
              }}
            >
              <img
                src={galleryImages[lightboxIdx]}
                alt={`${content.title || ''} - ${lightboxIdx + 1}`}
                className="max-w-[90vw] max-h-[85vh] object-contain select-none"
                style={{
                  transform: `scale(${zoomLevel}) translate(${panPosition.x / zoomLevel}px, ${panPosition.y / zoomLevel}px)`,
                  transition: isDragging ? 'none' : 'transform 0.3s ease',
                }}
                draggable={false}
              />
            </div>

            {/* Bottom Thumbnails */}
            {galleryImages.length > 1 && (
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2 bg-black/50 backdrop-blur-md rounded-2xl px-3 py-2 border border-white/10 z-10 max-w-[90vw] overflow-x-auto scrollbar-hide">
                {galleryImages.map((img, idx) => (
                  <div
                    key={idx}
                    onClick={(e) => { e.stopPropagation(); playDetent(idx / Math.max(1, galleryImages.length - 1)); setLightboxIdx(idx); setZoomLevel(1); setPanPosition({ x: 0, y: 0 }); }}
                    className={`w-14 h-10 rounded-lg overflow-hidden cursor-pointer transition-all flex-shrink-0 border-2 ${
                      idx === lightboxIdx ? 'border-white opacity-100 shadow-lg' : 'border-transparent opacity-50 hover:opacity-80'
                    }`}
                  >
                    <img src={img} alt="" className="w-full h-full object-cover" draggable={false} />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}
