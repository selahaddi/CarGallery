import { useEffect, useRef, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../LanguageContext';
import { useAtelier } from '../AtelierContext';
import './ScrollVideoTest.css';
import Icon from './Icon';

const INITIAL_BATCH_SIZE = 20;
const BACKGROUND_BATCH_SIZE = 12;
const BACKGROUND_BATCH_DELAY = 40;

export default function ScrollVideoTest({ fromMonthly = null }) {
  const { t, formatPrice } = useLanguage();
  const { playNavigate, playSwitch } = useAtelier();
  const canvasRef = useRef(null);
  const heroCopyRef = useRef(null);
  const scrollHintRef = useRef(null);
  const skipBtnRef = useRef(null);
  const scrollContainerRef = useRef(null);
  const stickyContainerRef = useRef(null);
  const controlsBarRef = useRef(null);

  const [loadProgress, setLoadProgress] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  const frameCount = 277; // 1-147 + 171-300
  const imagesRef = useRef([]);
  const loadedSetRef = useRef(new Set());
  const currentFrameIndexRef = useRef(0);
  const contextRef = useRef(null);
  const imagePathsRef = useRef([]);
  const cleanupRef = useRef(false);

  const getImagePaths = useCallback(() => {
    if (imagePathsRef.current.length > 0) return imagePathsRef.current;
    const paths = [];
    for (let i = 1; i <= 147; i++) {
      paths.push(`/Kareler/ezgif-frame-${i.toString().padStart(3, '0')}.jpg`);
    }
    for (let i = 171; i <= 300; i++) {
      paths.push(`/Kareler/ezgif-frame-${i.toString().padStart(3, '0')}.jpg`);
    }
    imagePathsRef.current = paths;
    return paths;
  }, []);

  const loadSingleImage = useCallback((index, paths) => {
    return new Promise((resolve) => {
      if (cleanupRef.current) {
        resolve(false);
        return;
      }
      if (imagesRef.current[index]?.complete && imagesRef.current[index]?.naturalWidth > 0) {
        loadedSetRef.current.add(index);
        resolve(true);
        return;
      }

      const img = new Image();
      img.onload = () => {
        if (cleanupRef.current) {
          resolve(false);
          return;
        }
        imagesRef.current[index] = img;
        loadedSetRef.current.add(index);
        resolve(true);
      };
      img.onerror = () => resolve(false);
      img.src = paths[index];
      imagesRef.current[index] = img;
    });
  }, []);

  const loadBatch = useCallback(
    async (indices, paths) => {
      await Promise.all(indices.map((idx) => loadSingleImage(idx, paths)));
      if (!cleanupRef.current) {
        setLoadProgress(Math.round((loadedSetRef.current.size / frameCount) * 100));
      }
    },
    [loadSingleImage, frameCount]
  );

  const handleSkipToCollection = () => {
    playNavigate();
    if (scrollContainerRef.current) {
      const rect = scrollContainerRef.current.getBoundingClientRect();
      const targetY = window.scrollY + rect.top + rect.height - window.innerHeight + 2;
      window.scrollTo({ top: targetY, behavior: 'smooth' });
    }
  };

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setReducedMotion(prefersReduced);

    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext('2d');
    if (!context) return;

    contextRef.current = context;
    cleanupRef.current = false;
    imagesRef.current = new Array(frameCount).fill(null);
    loadedSetRef.current.clear();

    const paths = getImagePaths();

    const drawImage = (img) => {
      const ctx = contextRef.current;
      if (!ctx || !canvas) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const canvasRatio = canvas.width / canvas.height;
      const imgRatio = img.width / img.height;

      let drawWidth,
        drawHeight,
        offsetX = 0,
        offsetY = 0;

      if (canvasRatio > imgRatio) {
        drawWidth = canvas.width;
        drawHeight = canvas.width / imgRatio;
        offsetY = (canvas.height - drawHeight) / 2;
      } else {
        drawHeight = canvas.height;
        drawWidth = canvas.height * imgRatio;
        offsetX = (canvas.width - drawWidth) / 2;
      }

      ctx.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);
    };

    const renderFrame = (index) => {
      if (!canvas || !contextRef.current) return;

      const img = imagesRef.current[index];
      if (img?.complete && img?.naturalWidth > 0) {
        drawImage(img);
        return;
      }

      let closest = null;
      let minDist = Infinity;
      for (const loadedIdx of loadedSetRef.current) {
        const dist = Math.abs(loadedIdx - index);
        if (dist < minDist) {
          minDist = dist;
          closest = loadedIdx;
        }
      }

      if (closest !== null) {
        const fallbackImg = imagesRef.current[closest];
        if (fallbackImg?.complete && fallbackImg?.naturalWidth > 0) {
          drawImage(fallbackImg);
        }
      }
    };

    const resizeCanvas = () => {
      if (!canvas) return;
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      renderFrame(currentFrameIndexRef.current);
    };

    window.addEventListener('resize', resizeCanvas);

    const handleScroll = () => {
      if (prefersReduced) return;
      const scrollContainer = scrollContainerRef.current;
      if (!scrollContainer) return;

      const rect = scrollContainer.getBoundingClientRect();
      const maxScroll = Math.max(1, rect.height - window.innerHeight);
      const scrolled = -rect.top;
      const scrollFraction = Math.min(1, Math.max(0, scrolled / maxScroll));

      const frameIndex = Math.min(frameCount - 1, Math.floor(scrollFraction * frameCount));

      if (frameIndex !== currentFrameIndexRef.current) {
        currentFrameIndexRef.current = frameIndex;


        requestAnimationFrame(() => renderFrame(currentFrameIndexRef.current));
      }

      // Açılış metni ilk kaydırmada yukarı kayarak kaybolur, video sahneyi devralır
      if (heroCopyRef.current) {
        const copyT = Math.min(1, scrollFraction / 0.16);
        heroCopyRef.current.style.opacity = String(1 - copyT);
        heroCopyRef.current.style.transform = `translateY(${-copyT * 40}px)`;
        heroCopyRef.current.style.visibility = copyT >= 1 ? 'hidden' : 'visible';
      }

      // "Aşağı kaydır" ipucu yalnızca en üstte; video oynarken yerine kısayol butonu gelir
      if (scrollHintRef.current) {
        scrollHintRef.current.style.opacity = String(Math.max(0, 1 - scrollFraction / 0.08));
      }
      if (skipBtnRef.current) {
        const fadeIn = Math.min(1, Math.max(0, (scrollFraction - 0.12) / 0.08));
        const fadeOut = scrollFraction < 0.65 ? 1 : Math.max(0, 1 - (scrollFraction - 0.65) / 0.15);
        const skipOpacity = Math.min(fadeIn, fadeOut);
        skipBtnRef.current.style.opacity = String(skipOpacity);
        skipBtnRef.current.style.visibility = skipOpacity <= 0.01 ? 'hidden' : 'visible';
      }

      if (controlsBarRef.current) {
        const barOpacity = scrollFraction < 0.65 ? 1 : Math.max(0, 1 - (scrollFraction - 0.65) / 0.15);
        controlsBarRef.current.style.opacity = String(barOpacity);
      }

      // Cross-dissolve the sticky video smoothly so the showroom underneath emerges seamlessly
      if (stickyContainerRef.current) {
        if (scrollFraction > 0.78) {
          const t = Math.min(1, (scrollFraction - 0.78) / 0.22);
          const eased = 1 - t * t * (3 - 2 * t); // smoothstep fade out
          stickyContainerRef.current.style.opacity = String(Math.max(0, eased));
        } else {
          stickyContainerRef.current.style.opacity = '1';
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });

    const startProgressiveLoading = async () => {
      // Phase 1: First frame immediately for reduced motion, or initial batch for normal motion
      if (prefersReduced) {
        await loadBatch([0], paths);
        if (!cleanupRef.current) {
          resizeCanvas();
          setLoadProgress(100);
        }
        return;
      }

      const initialIndices = [];
      for (let i = 0; i < Math.min(INITIAL_BATCH_SIZE, frameCount); i++) {
        initialIndices.push(i);
      }
      await loadBatch(initialIndices, paths);
      if (cleanupRef.current) return;

      resizeCanvas();

      // Phase 1.5: Sparse keyframes (every 8th frame) so fast scrolling is immediately smooth
      const keyframeIndices = [];
      for (let i = INITIAL_BATCH_SIZE; i < frameCount; i += 8) {
        if (!loadedSetRef.current.has(i)) keyframeIndices.push(i);
      }
      await loadBatch(keyframeIndices, paths);
      if (cleanupRef.current) return;

      // Phase 2: Fill remaining frames in small idle batches
      const remainingIndices = [];
      for (let i = INITIAL_BATCH_SIZE; i < frameCount; i++) {
        if (!loadedSetRef.current.has(i)) {
          remainingIndices.push(i);
        }
      }

      for (
        let batchStart = 0;
        batchStart < remainingIndices.length;
        batchStart += BACKGROUND_BATCH_SIZE
      ) {
        if (cleanupRef.current) return;
        const batchIndices = remainingIndices.slice(
          batchStart,
          batchStart + BACKGROUND_BATCH_SIZE
        );
        await loadBatch(batchIndices, paths);

        if (batchStart + BACKGROUND_BATCH_SIZE < remainingIndices.length) {
          await new Promise((resolve) => {
            if (typeof requestIdleCallback !== 'undefined') {
              requestIdleCallback(() => resolve(), { timeout: BACKGROUND_BATCH_DELAY + 80 });
            } else {
              setTimeout(resolve, BACKGROUND_BATCH_DELAY);
            }
          });
        }
      }
    };

    startProgressiveLoading();

    return () => {
      cleanupRef.current = true;
      window.removeEventListener('resize', resizeCanvas);
      window.removeEventListener('scroll', handleScroll);
      imagesRef.current.forEach((img) => {
        if (img) {
          img.onload = null;
          img.onerror = null;
          img.src = '';
        }
      });
      imagesRef.current = [];
      loadedSetRef.current.clear();
      contextRef.current = null;
    };
  }, [getImagePaths, loadBatch, frameCount]);

  return (
    <div className="scroll-test-wrapper">
      <div
        className={`scroll-container ${reducedMotion ? 'reduced-motion' : ''}`}
        ref={scrollContainerRef}
      >
        <div className="sticky-container" ref={stickyContainerRef}>
          <canvas id="video-canvas" ref={canvasRef} aria-hidden="true"></canvas>

          {/* Açılış metni: marka, değer önerisi ve iki net eylem */}
          <div className="hero-copy" ref={heroCopyRef}>
            <img className="hero-logo" src="/PROFİ.png" alt="AutoRaten — Profi Auto Raten" />

            <h1 className="hero-title font-editorial">
              <span className="block">{t('hero_title_1')}</span>
              <span className="block italic text-[#C8B28E]">{t('hero_title_2')}</span>
            </h1>

            <p className="hero-subtitle">{t('hero_subtitle')}</p>

            {fromMonthly ? (
              <p className="hero-from">
                <span className="hero-from-label">{t('hero_from_label')}</span>
                <span className="hero-from-value font-editorial">{formatPrice(fromMonthly)}</span>
              </p>
            ) : null}

            <div className="hero-actions">
              <button type="button" onClick={handleSkipToCollection} className="hero-btn hero-btn-primary">
                <span>{t('skip_to_collection')}</span>
                <Icon name="south" className="text-[16px]" />
              </button>
              <Link to="/services" onClick={() => playSwitch(true)} className="hero-btn hero-btn-ghost">
                {t('hero_cta_secondary')}
              </Link>
            </div>
          </div>

          {/* Alt şerit: tam genişlik, en üstte kaydırma ipucu; video oynarken kısayol */}
          <div className="hero-controls-bar" ref={controlsBarRef}>
            <div className="hero-controls-inner">
              {!reducedMotion ? (
                <div ref={scrollHintRef} className="flex items-center gap-3 text-[#F7F5F0]/80" aria-hidden="true">
                  <span className="w-[1px] h-8 bg-[#F7F5F0]/25 relative overflow-hidden block">
                    <span className="absolute inset-x-0 top-0 h-1/2 bg-[#C8B28E] scroll-line-indicator" />
                  </span>
                  <span className="text-[10px] uppercase tracking-[0.24em]">{t('scroll_hint')}</span>
                </div>
              ) : (
                <div />
              )}

              {!reducedMotion && (
                <button
                  type="button"
                  ref={skipBtnRef}
                  onClick={handleSkipToCollection}
                  className="hero-btn hero-btn-ghost hero-skip-btn"
                  style={{ opacity: 0, visibility: 'hidden' }}
                >
                  <span>{t('skip_to_collection')}</span>
                  <Icon name="south" className="text-[15px]" />
                </button>
              )}
            </div>
          </div>

          {/* Yükleme çizgisi (yüzde 100'de kaybolur) */}
          {loadProgress < 100 && (
            <div className="absolute bottom-0 inset-x-0 h-[2px] bg-white/10 z-30 pointer-events-none">
              <div
                className="h-full bg-[#C8B28E] transition-all duration-300"
                style={{ width: `${loadProgress}%` }}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
