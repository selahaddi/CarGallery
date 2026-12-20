import fs from 'fs';
import path from 'path';

let cachedDict = null;

function loadCache() {
  if (cachedDict) return cachedDict;
  try {
    const cachePath = path.join(process.cwd(), 'yedekler', 'translations_cache.json');
    if (fs.existsSync(cachePath)) {
      cachedDict = JSON.parse(fs.readFileSync(cachePath, 'utf-8'));
      return cachedDict;
    }
  } catch (err) {
    console.warn('Translation cache load error:', err.message);
  }
  cachedDict = { en: {}, de: {}, fr: {} };
  return cachedDict;
}

async function fetchMyMemory(text, targetLang) {
  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text.slice(0, 450))}&langpair=tr|${encodeURIComponent(targetLang)}`;
    const resp = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!resp.ok) return text;
    const data = await resp.json();
    const candidate = data?.responseData?.translatedText;
    if (
      candidate &&
      !candidate.includes('MYMEMORY WARNING') &&
      !candidate.includes('PLEASE SELECT TWO DISTINCT LANGUAGES')
    ) {
      return candidate;
    }
    return text;
  } catch {
    return text;
  }
}

// Vercel Serverless Function: POST /api/translate
export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const { targetLang, texts } = req.body || {};
    if (!targetLang || !['en', 'de', 'fr', 'tr'].includes(targetLang)) {
      return res.status(400).json({ error: 'Invalid targetLang' });
    }
    if (!Array.isArray(texts)) {
      return res.status(400).json({ error: 'texts array is required' });
    }

    const unique = Array.from(
      new Set(
        texts
          .filter((t) => typeof t === 'string' && t.trim().length > 0)
          .map((t) => t.trim())
      )
    );

    const translations = {};
    if (targetLang === 'tr' || unique.length === 0) {
      for (const txt of unique) translations[txt] = txt;
      return res.status(200).json({ translations });
    }

    const cache = loadCache();
    const langCache = cache[targetLang] || {};
    const missing = [];

    for (const txt of unique) {
      if (langCache[txt]) {
        translations[txt] = langCache[txt];
      } else {
        missing.push(txt);
      }
    }

    // Fallback live translation for any uncached text (limited concurrency)
    const slice = missing.slice(0, 12);
    await Promise.all(
      slice.map(async (txt) => {
        translations[txt] = await fetchMyMemory(txt, targetLang);
      })
    );
    for (const txt of missing.slice(12)) {
      translations[txt] = txt;
    }

    return res.status(200).json({ translations });
  } catch (err) {
    console.error('Vercel translate error:', err);
    return res.status(500).json({ error: err.message });
  }
}
