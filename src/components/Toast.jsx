import { useEffect } from 'react';
import { useLanguage } from '../LanguageContext';
import Icon from './Icon';

/**
 * Sitenin tasarım diline uygun bildirim (tarayıcının alert() penceresi yerine).
 * toast: { tone: 'success' | 'error', title, message } | null
 */
export default function Toast({ toast, onClose, duration = 6000 }) {
  const { t } = useLanguage();

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(onClose, duration);
    return () => clearTimeout(timer);
  }, [toast, onClose, duration]);

  if (!toast) return null;
  const isError = toast.tone === 'error';

  return (
    <div
      role={isError ? 'alert' : 'status'}
      aria-live={isError ? 'assertive' : 'polite'}
      className="fixed z-[10000] bottom-24 md:bottom-8 left-4 right-4 md:left-auto md:right-8 md:w-[380px] bg-[var(--ag-surface)] border border-[var(--ag-border)] shadow-[0_18px_48px_rgba(0,0,0,0.22)] p-5 flex gap-4 items-start ag-toast-in"
    >
      <Icon name={isError ? 'error' : 'check_circle'} size={22} className={isError ? 'text-[#B4533C]' : 'text-[var(--ag-accent)]'} />
      <div className="flex-1 min-w-0">
        {toast.title && (
          <p className="text-[11px] uppercase tracking-[0.18em] text-[var(--ag-ink)] font-medium mb-1">{toast.title}</p>
        )}
        <p className="text-sm text-[var(--ag-muted)] leading-relaxed">{toast.message}</p>
      </div>
      <button
        type="button"
        onClick={onClose}
        className="text-[var(--ag-muted)] hover:text-[var(--ag-ink)] transition-colors"
        aria-label={t('toast_close')}
      >
        <Icon name="close" className="text-lg" />
      </button>
    </div>
  );
}
