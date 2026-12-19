import { createContext, useContext, useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { soundEngine } from './utils/soundEngine';

const AtelierContext = createContext();

export function AtelierProvider({ children }) {
  const [atelierMode, setAtelierModeState] = useState(() => {
    const saved = localStorage.getItem('atelierMode');
    return saved === 'night' ? 'night' : 'day';
  });

  const [soundEnabled, setSoundEnabledState] = useState(() => {
    return localStorage.getItem('atelierSound') === 'on';
  });

  const spotRef = useRef({ x: 0, y: 0, tx: 0, ty: 0 });
  const rafRef = useRef(null);

  const isNight = atelierMode === 'night';

  useEffect(() => {
    document.documentElement.setAttribute('data-atelier', atelierMode);
    localStorage.setItem('atelierMode', atelierMode);
  }, [atelierMode]);

  // Unlock AudioContext on first user gesture if soundEnabled was persisted as 'on'
  useEffect(() => {
    if (!soundEnabled) return;
    const unlock = () => {
      soundEngine.init();
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, [soundEnabled]);

  // Smooth LERP spotlight tracking in Night Atelier mode
  useEffect(() => {
    if (!isNight || typeof window === 'undefined') return;

    const initX = window.innerWidth * 0.5;
    const initY = window.innerHeight * 0.42;
    spotRef.current = { x: initX, y: initY, tx: initX, ty: initY };
    document.documentElement.style.setProperty('--spot-x', `${initX}px`);
    document.documentElement.style.setProperty('--spot-y', `${initY}px`);

    const onMove = (e) => {
      spotRef.current.tx = e.clientX;
      spotRef.current.ty = e.clientY;
    };

    const tick = () => {
      const s = spotRef.current;
      s.x += (s.tx - s.x) * 0.11;
      s.y += (s.ty - s.y) * 0.11;
      document.documentElement.style.setProperty('--spot-x', `${s.x.toFixed(1)}px`);
      document.documentElement.style.setProperty('--spot-y', `${s.y.toFixed(1)}px`);
      rafRef.current = requestAnimationFrame(tick);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('pointermove', onMove);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [isNight]);

  const toggleAtelierMode = useCallback(() => {
    setAtelierModeState((prev) => {
      const next = prev === 'day' ? 'night' : 'day';
      if (soundEnabled) {
        soundEngine.playLightingRelay(next === 'night');
      }
      return next;
    });
  }, [soundEnabled]);

  const toggleSound = useCallback(() => {
    setSoundEnabledState((prev) => {
      const next = !prev;
      localStorage.setItem('atelierSound', next ? 'on' : 'off');
      if (next) {
        soundEngine.init();
        soundEngine.playConciergeChime();
      }
      return next;
    });
  }, []);

  const playDetent = useCallback(
    (ratio = 0.5) => {
      if (soundEnabled) soundEngine.playRotaryDetent(ratio);
    },
    [soundEnabled]
  );

  const playSwitch = useCallback(
    (isOn = true) => {
      if (soundEnabled) soundEngine.playMechanicalSwitch(isOn);
    },
    [soundEnabled]
  );

  const playHover = useCallback(() => {
    if (soundEnabled) soundEngine.playHoverBrush();
  }, [soundEnabled]);

  const playChime = useCallback(() => {
    if (soundEnabled) soundEngine.playConciergeChime();
  }, [soundEnabled]);

  const playTap = useCallback(() => {
    if (soundEnabled) soundEngine.playSoftTap();
  }, [soundEnabled]);

  const playShutter = useCallback(
    (isOpening = true) => {
      if (soundEnabled) soundEngine.playCameraShutter(isOpening);
    },
    [soundEnabled]
  );

  const playNavigate = useCallback(() => {
    if (soundEnabled) soundEngine.playRoomTransition();
  }, [soundEnabled]);

  const playSuccess = useCallback(() => {
    if (soundEnabled) soundEngine.playSuccessResolution();
  }, [soundEnabled]);

  const value = useMemo(
    () => ({
      atelierMode,
      isNight,
      soundEnabled,
      toggleAtelierMode,
      toggleSound,
      playDetent,
      playSwitch,
      playHover,
      playChime,
      playTap,
      playShutter,
      playNavigate,
      playSuccess,
    }),
    [
      atelierMode,
      isNight,
      soundEnabled,
      toggleAtelierMode,
      toggleSound,
      playDetent,
      playSwitch,
      playHover,
      playChime,
      playTap,
      playShutter,
      playNavigate,
      playSuccess,
    ]
  );

  return (
    <AtelierContext.Provider value={value}>
      {children}
      {/* Architectural Museum Spotlight Overlay (visible in Night Atelier mode) */}
      <div
        aria-hidden="true"
        className={`atelier-spotlight-overlay ${isNight ? 'is-active' : ''}`}
      />
    </AtelierContext.Provider>
  );
}

export function useAtelier() {
  const ctx = useContext(AtelierContext);
  if (!ctx) {
    throw new Error('useAtelier must be used within an AtelierProvider');
  }
  return ctx;
}
