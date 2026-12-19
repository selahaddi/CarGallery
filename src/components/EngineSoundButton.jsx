import { useState, useEffect, useRef } from 'react';
import { Volume2, Square } from 'lucide-react';
import { soundEngine } from '../utils/soundEngine';
import { useLanguage } from '../LanguageContext';

const BAR_WEIGHTS = [0.45, 0.75, 1.0, 0.65, 0.9, 0.55, 0.85, 0.5];

export default function EngineSoundButton({ title, category, compact = false }) {
  const { t } = useLanguage();
  const [playing, setPlaying] = useState(false);
  const [telemetry, setTelemetry] = useState({
    rpm: 0,
    maxRpm: 6500,
    level: 0,
    profileLabel: '',
  });
  const stopRef = useRef(null);

  useEffect(() => {
    return () => {
      if (stopRef.current) {
        stopRef.current();
        stopRef.current = null;
      }
    };
  }, [title]);

  const handleToggle = (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (playing) {
      if (stopRef.current) stopRef.current();
      stopRef.current = null;
      setPlaying(false);
      return;
    }

    setPlaying(true);
    stopRef.current = soundEngine.startEnginePreview({
      title,
      category,
      onFrame: (data) => {
        setTelemetry(data);
      },
      onComplete: () => {
        setPlaying(false);
        stopRef.current = null;
      },
    });
  };

  if (compact) {
    return (
      <button
        type="button"
        onClick={handleToggle}
        title={playing ? t('engine_stop') : t('engine_listen')}
        className="inline-flex items-center gap-2 px-3 py-1.5 border border-[var(--ag-border-strong)] bg-[var(--ag-surface)] hover:border-[var(--ag-accent)] text-[10px] uppercase tracking-[0.18em] text-[var(--ag-ink)] transition-colors"
      >
        {playing ? (
          <>
            <span className="flex items-end gap-[2px] h-3">
              {BAR_WEIGHTS.slice(0, 5).map((w, i) => (
                <span
                  key={i}
                  className="w-[2px] bg-[var(--ag-accent)] transition-all duration-75"
                  style={{
                    height: `${Math.max(22, Math.round((0.3 + telemetry.level * w) * 100))}%`,
                  }}
                />
              ))}
            </span>
            <span className="tabular-nums text-[var(--ag-accent)]">
              {telemetry.rpm.toLocaleString('de-DE')} RPM
            </span>
          </>
        ) : (
          <>
            <Volume2 className="w-3.5 h-3.5 text-[var(--ag-accent)]" />
            <span>{t('engine_listen')}</span>
          </>
        )}
      </button>
    );
  }

  return (
    <div className="border border-[var(--ag-border)] bg-[var(--ag-surface)] p-4 sm:px-5 flex flex-wrap items-center justify-between gap-4 transition-colors">
      <div className="flex items-center gap-3.5 min-w-0">
        <button
          type="button"
          onClick={handleToggle}
          className={`inline-flex items-center gap-2.5 px-4 py-2.5 text-[10px] uppercase tracking-[0.2em] border transition-colors shrink-0 ${
            playing
              ? 'bg-[var(--ag-btn-bg)] text-[var(--ag-btn-ink)] border-[var(--ag-btn-bg)]'
              : 'bg-transparent text-[var(--ag-ink)] border-[var(--ag-border-strong)] hover:border-[var(--ag-ink)]'
          }`}
        >
          {playing ? (
            <>
              <Square className="w-3 h-3 fill-current" />
              <span>{t('engine_stop')}</span>
            </>
          ) : (
            <>
              <Volume2 className="w-3.5 h-3.5 text-[var(--ag-accent)]" />
              <span>{t('engine_listen')}</span>
            </>
          )}
        </button>

        <div className="min-w-0">
          <p className="text-[10px] uppercase tracking-[0.18em] text-[var(--ag-accent)] font-medium truncate">
            {playing
              ? telemetry.profileLabel
              : soundEngine.detectEngineProfile(title, category).label}
          </p>
          <p className="text-xs text-[var(--ag-muted)] mt-0.5 tabular-nums">
            {playing
              ? `${telemetry.rpm.toLocaleString('de-DE')} RPM · ${t('engine_active_acoustic')}`
              : t('engine_acoustic_hint')}
          </p>
        </div>
      </div>

      {/* Live Acoustic Spectrum Bars */}
      <div className="flex items-end gap-1 h-7 px-2" aria-hidden="true">
        {BAR_WEIGHTS.map((w, idx) => {
          const activeHeight = playing
            ? Math.max(18, Math.min(100, Math.round((0.22 + telemetry.level * w * 0.95) * 100)))
            : 18;
          return (
            <span
              key={idx}
              className="w-[3px] transition-all duration-75"
              style={{
                height: `${activeHeight}%`,
                backgroundColor: playing ? 'var(--ag-accent)' : 'var(--ag-border-strong)',
              }}
            />
          );
        })}
      </div>
    </div>
  );
}
