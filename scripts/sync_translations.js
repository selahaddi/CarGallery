/**
 * Araç metinlerini (kategori, özet, açıklama, özellikler, etiketler) DE/EN/FR'ye çevirir
 * ve SQLite önbelleğini Vercel'in okuduğu yedekler/translations_cache.json dosyasına aktarır.
 *
 * Kullanım:  npm run server   (ayrı terminalde)
 *            node scripts/sync_translations.js
 *
 * Not: MyMemory ücretsiz sürümünün günlük karakter sınırı vardır; çevrilemeyen metinler
 * bir sonraki çalıştırmada tekrar denenir (önbellekte olanlar yeniden çevrilmez).
 */
import fs from 'fs';
import path from 'path';
import Database from 'better-sqlite3';

const API = process.env.API_URL || 'http://127.0.0.1:5005';
const LANGS = ['de', 'en', 'fr'];
const root = process.cwd();
const contentsPath = path.join(root, 'yedekler', 'contents.json');
const cachePath = path.join(root, 'yedekler', 'translations_cache.json');
const dbPath = path.join(root, 'server', 'data', 'galeri.sqlite');

const contents = JSON.parse(fs.readFileSync(contentsPath, 'utf-8'));
const texts = new Set();
for (const c of contents) {
  if (c.status === false || c.status === 0) continue;
  for (const t of [c.category, c.summary, c.body, ...(c.features || []), ...(c.tags || [])]) {
    if (typeof t === 'string' && t.trim()) texts.add(t.trim());
  }
}
const all = [...texts];
console.log(`${all.length} metin bulundu.`);

for (const lang of LANGS) {
  // Sunucu en fazla 300 metin kabul eder; küçük gruplar halinde gönder
  for (let i = 0; i < all.length; i += 25) {
    const batch = all.slice(i, i + 25);
    const resp = await fetch(`${API}/api/translate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ targetLang: lang, texts: batch }),
    });
    if (!resp.ok) {
      console.error(`${lang}: API hatası ${resp.status}. Sunucu çalışıyor mu? (npm run server)`);
      process.exit(1);
    }
  }
  console.log(`${lang}: istekler tamamlandı`);
}

// SQLite önbelleğini JSON'a aktar (mevcut kayıtlarla birleştir)
const existing = fs.existsSync(cachePath) ? JSON.parse(fs.readFileSync(cachePath, 'utf-8')) : {};
const db = new Database(dbPath, { readonly: true });
const rows = db.prepare('SELECT target_lang, source_text, translated_text FROM translations_cache').all();
db.close();

const out = { ...existing };
for (const lang of LANGS) out[lang] = { ...(existing[lang] || {}) };
for (const r of rows) {
  if (!LANGS.includes(r.target_lang)) continue;
  out[r.target_lang][r.source_text.trim()] = r.translated_text;
}

fs.writeFileSync(cachePath, JSON.stringify(out, null, 2) + '\n');
for (const lang of LANGS) {
  const done = all.filter((t) => out[lang][t]).length;
  console.log(`${lang}: ${done}/${all.length} metin önbellekte`);
}
