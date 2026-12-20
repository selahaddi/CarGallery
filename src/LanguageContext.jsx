import { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { translations } from './translations';

const LanguageContext = createContext();

// Global in-memory cache shared across all components: { en: Map, de: Map }
const memoryCache = {
  en: new Map(),
  de: new Map(),
  fr: new Map(),
};

const inflightRequests = {
  en: new Set(),
  de: new Set(),
  fr: new Set(),
};

// Site Almanya merkezli; müşteri kitlesi Avrupa geneli (DE, TR, FR, ...)
export const SUPPORTED_LANGUAGES = ['de', 'en', 'fr', 'tr'];
const DEFAULT_LANGUAGE = 'de';

// Sayı ve para birimi biçimleri: de/fr → "185.000 €" / "185 000 €", tr → "€185.000"
export const LOCALES = { de: 'de-DE', en: 'en-IE', fr: 'fr-FR', tr: 'tr-TR' };

function detectInitialLanguage() {
  // 1) Paylaşılan/indekslenen bağlantıdaki ?lang=xx her şeyden önce gelir
  try {
    const fromUrl = new URLSearchParams(window.location.search).get('lang');
    if (fromUrl && SUPPORTED_LANGUAGES.includes(fromUrl)) return fromUrl;
  } catch {
    // SSR veya URL erişilemiyor
  }
  try {
    const saved = localStorage.getItem('appLanguage');
    if (saved && SUPPORTED_LANGUAGES.includes(saved)) return saved;
  } catch {
    // localStorage erişilemiyor (gizli mod vb.)
  }
  const prefs = typeof navigator !== 'undefined' ? (navigator.languages || [navigator.language]) : [];
  for (const pref of prefs) {
    const code = String(pref || '').slice(0, 2).toLowerCase();
    if (SUPPORTED_LANGUAGES.includes(code)) return code;
  }
  return DEFAULT_LANGUAGE;
}

function getLocalizedString(lang, key) {
  // Eksik anahtar zinciri: seçili dil → İngilizce → Türkçe (kaynak dil)
  const dict = translations[lang] || translations[DEFAULT_LANGUAGE];
  if (dict[key] !== undefined) return dict[key];
  if (translations.en[key] !== undefined) return translations.en[key];
  return translations.tr[key] ?? key;
}

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(detectInitialLanguage);
  const [cacheVersion, setCacheVersion] = useState(0);
  const [translatingCount, setTranslatingCount] = useState(0);
  const pendingFlushRef = useRef({ en: new Set(), de: new Set(), fr: new Set() });
  const flushTimerRef = useRef(null);

  const setLanguage = useCallback((lang) => {
    if (SUPPORTED_LANGUAGES.includes(lang)) {
      setLanguageState(lang);
      localStorage.setItem('appLanguage', lang);
      document.documentElement.lang = lang;
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const flushBatch = useCallback(async (targetLang) => {
    if (targetLang === 'tr') return;
    const pendingSet = pendingFlushRef.current[targetLang];
    if (!pendingSet || pendingSet.size === 0) return;

    const batch = Array.from(pendingSet);
    pendingSet.clear();

    const toFetch = batch.filter(
      (txt) => !memoryCache[targetLang].has(txt) && !inflightRequests[targetLang].has(txt)
    );
    if (toFetch.length === 0) return;

    toFetch.forEach((txt) => inflightRequests[targetLang].add(txt));
    setTranslatingCount((c) => c + 1);

    try {
      const resp = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetLang, texts: toFetch }),
      });

      if (resp.ok) {
        const data = await resp.json();
        const dict = data?.translations || {};
        for (const src of toFetch) {
          if (dict[src]) {
            memoryCache[targetLang].set(src, dict[src]);
          }
        }
        setCacheVersion((v) => v + 1);
      }
    } catch (err) {
      console.warn('Translation request failed:', err);
    } finally {
      toFetch.forEach((txt) => inflightRequests[targetLang].delete(txt));
      setTranslatingCount((c) => Math.max(0, c - 1));
    }
  }, []);

  const queueTextsForTranslation = useCallback(
    (texts, targetLang = language) => {
      if (!targetLang || targetLang === 'tr' || !Array.isArray(texts)) return;
      let added = false;
      for (const raw of texts) {
        if (typeof raw !== 'string') continue;
        const trimmed = raw.trim();
        if (!trimmed) continue;
        if (memoryCache[targetLang].has(trimmed) || inflightRequests[targetLang].has(trimmed)) continue;
        pendingFlushRef.current[targetLang].add(trimmed);
        added = true;
      }
      if (added) {
        if (flushTimerRef.current) clearTimeout(flushTimerRef.current);
        flushTimerRef.current = setTimeout(() => {
          flushBatch(targetLang);
        }, 30);
      }
    },
    [language, flushBatch]
  );

  // Automatic lookup helper: returns translated string if cached, else queues it and returns source
  const trText = useCallback(
    (text) => {
      if (typeof text !== 'string' || !text.trim()) return text;
      if (language === 'tr') return text;
      const trimmed = text.trim();
      const cached = memoryCache[language]?.get(trimmed);
      if (cached) return cached;
      return text;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [language, cacheVersion]
  );

  const t = useCallback((key) => getLocalizedString(language, key), [language]);

  const locale = LOCALES[language] || LOCALES[DEFAULT_LANGUAGE];

  const formatNumber = useCallback(
    (value) => {
      const n = parseFloat(value);
      if (isNaN(n)) return value ?? '';
      return new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(n);
    },
    [locale]
  );

  // Tüm fiyatlar Euro; sembolün yeri ve ayraçlar dile göre değişir
  const formatPrice = useCallback(
    (value) => {
      const n = parseFloat(value);
      if (isNaN(n)) return '—';
      return new Intl.NumberFormat(locale, {
        style: 'currency',
        currency: 'EUR',
        maximumFractionDigits: 0,
      }).format(n);
    },
    [locale]
  );

  const value = useMemo(
    () => ({
      language,
      setLanguage,
      t,
      locale,
      formatNumber,
      formatPrice,
      trText,
      queueTextsForTranslation,
      cacheVersion,
      isTranslating: translatingCount > 0,
    }),
    [language, setLanguage, t, locale, formatNumber, formatPrice, trText, queueTextsForTranslation, cacheVersion, translatingCount]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}

/**
 * Automatically translates a single vehicle/content object's text fields
 * (category, summary, body, features, tags) when language !== 'tr'.
 */
export function useTranslatedContent(item) {
  const { language, trText, queueTextsForTranslation } = useLanguage();

  useEffect(() => {
    if (!item || language === 'tr') return;
    const texts = [
      item.category,
      item.summary,
      item.body,
      ...(Array.isArray(item.features) ? item.features : []),
      ...(Array.isArray(item.tags) ? item.tags : []),
    ].filter(Boolean);
    queueTextsForTranslation(texts, language);
  }, [item, language, queueTextsForTranslation]);

  return useMemo(() => {
    if (!item || language === 'tr') return item;
    return {
      ...item,
      category: item.category ? trText(item.category) : item.category,
      summary: item.summary ? trText(item.summary) : item.summary,
      body: item.body ? trText(item.body) : item.body,
      features: Array.isArray(item.features) ? item.features.map((f) => trText(f)) : item.features,
      tags: Array.isArray(item.tags) ? item.tags.map((tag) => trText(tag)) : item.tags,
    };
  }, [item, language, trText]);
}

/**
 * Automatically batch-translates a list of vehicle/content objects
 * in a single request when language !== 'tr'.
 */
export function useTranslatedContents(items) {
  const { language, trText, queueTextsForTranslation } = useLanguage();

  useEffect(() => {
    if (!Array.isArray(items) || items.length === 0 || language === 'tr') return;
    const texts = [];
    for (const item of items) {
      if (item.category) texts.push(item.category);
      if (item.summary) texts.push(item.summary);
    }
    queueTextsForTranslation(texts, language);
  }, [items, language, queueTextsForTranslation]);

  return useMemo(() => {
    if (!Array.isArray(items) || language === 'tr') return items;
    return items.map((item) => ({
      ...item,
      category: item.category ? trText(item.category) : item.category,
      summary: item.summary ? trText(item.summary) : item.summary,
    }));
  }, [items, language, trText]);
}
