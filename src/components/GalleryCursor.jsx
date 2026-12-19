import { useEffect, useRef, useState } from 'react';
import { useAtelier } from '../AtelierContext';

export default function GalleryCursor() {
  const { playHover } = useAtelier();
  const playHoverRef = useRef(playHover);
  const cursorRef = useRef(null);
  const labelRef = useRef(null);
  const posRef = useRef({ x: -100, y: -100, tx: -100, ty: -100 });
  const rafRef = useRef(null);
  const activeTargetRef = useRef(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    playHoverRef.current = playHover;
  }, [playHover]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!finePointer || reduced) return;

    setEnabled(true);

    const onMove = (e) => {
      posRef.current.tx = e.clientX;
      posRef.current.ty = e.clientY;

      const target = e.target instanceof Element ? e.target.closest('[data-cursor]') : null;
      const el = cursorRef.current;
      const lbl = labelRef.current;
      if (!el || !lbl) return;

      if (target) {
        const text = target.getAttribute('data-cursor') || '';
        if (lbl.textContent !== text) lbl.textContent = text;
        if (activeTargetRef.current !== target) {
          activeTargetRef.current = target;
          el.style.opacity = '1';
          el.style.width = '82px';
          el.style.height = '82px';
          playHoverRef.current();
        }
      } else if (activeTargetRef.current) {
        activeTargetRef.current = null;
        el.style.opacity = '0';
        el.style.width = '20px';
        el.style.height = '20px';
      }
    };

    const onLeave = () => {
      const el = cursorRef.current;
      activeTargetRef.current = null;
      if (el) {
        el.style.opacity = '0';
        el.style.width = '20px';
        el.style.height = '20px';
      }
    };

    const tick = () => {
      const p = posRef.current;
      p.x += (p.tx - p.x) * 0.18;
      p.y += (p.ty - p.y) * 0.18;
      if (cursorRef.current) {
        cursorRef.current.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0) translate(-50%, -50%)`;
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('mouseleave', onLeave);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  if (!enabled) return null;

  return (
    <div
      ref={cursorRef}
      aria-hidden="true"
      className="fixed top-0 left-0 rounded-full bg-[var(--ag-btn-bg)]/92 text-[var(--ag-btn-ink)] backdrop-blur-sm border border-[var(--ag-accent)]/45 flex items-center justify-center pointer-events-none select-none shadow-[0_12px_32px_rgba(0,0,0,0.25)]"
      style={{
        zIndex: 9998,
        width: '20px',
        height: '20px',
        opacity: 0,
        transition:
          'opacity 0.22s ease, width 0.28s cubic-bezier(0.22, 1, 0.36, 1), height 0.28s cubic-bezier(0.22, 1, 0.36, 1), background-color 0.4s ease, color 0.4s ease',
        willChange: 'transform, opacity, width, height',
      }}
    >
      <span
        ref={labelRef}
        className="text-[9px] uppercase tracking-[0.22em] font-medium whitespace-nowrap"
      />
    </div>
  );
}
