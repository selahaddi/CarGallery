/**
 * Derleme sonrası dist/sitemap.xml ve dist/robots.txt üretir.
 *
 * Site adresi sırasıyla şuradan alınır:
 *   1. SITE_URL (ör. https://www.autoraten.de)
 *   2. VERCEL_PROJECT_PRODUCTION_URL (Vercel derlemesinde otomatik gelir)
 *   3. http://localhost:5173 (yerel)
 *
 * Kullanım: node scripts/generate_sitemap.js   (npm run build bunu otomatik çalıştırır)
 */
import fs from 'fs';
import path from 'path';

const LANGS = ['de', 'en', 'fr', 'tr'];
const root = process.cwd();
const distDir = path.join(root, 'dist');
const contentsPath = path.join(root, 'yedekler', 'contents.json');

function resolveSiteUrl() {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/+$/, '');
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return 'http://localhost:5173';
}

function xmlEscape(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function urlEntry(site, pathname, lastmod, priority) {
  const loc = `${site}${pathname}`;
  const alternates = LANGS.map(
    (l) => `    <xhtml:link rel="alternate" hreflang="${l}" href="${xmlEscape(`${loc}?lang=${l}`)}"/>`
  ).join('\n');
  return [
    '  <url>',
    `    <loc>${xmlEscape(loc)}</loc>`,
    lastmod ? `    <lastmod>${lastmod}</lastmod>` : null,
    `    <priority>${priority}</priority>`,
    alternates,
    `    <xhtml:link rel="alternate" hreflang="x-default" href="${xmlEscape(loc)}"/>`,
    '  </url>',
  ]
    .filter(Boolean)
    .join('\n');
}

function main() {
  if (!fs.existsSync(distDir)) {
    console.error('dist/ bulunamadı. Önce "vite build" çalıştırın.');
    process.exit(1);
  }

  const site = resolveSiteUrl();
  let contents = [];
  try {
    contents = JSON.parse(fs.readFileSync(contentsPath, 'utf-8'));
  } catch (err) {
    console.warn('contents.json okunamadı, yalnızca sabit sayfalar eklenecek:', err.message);
  }

  const today = new Date().toISOString().slice(0, 10);
  const entries = [
    urlEntry(site, '/', today, '1.0'),
    urlEntry(site, '/services', today, '0.6'),
    urlEntry(site, '/impressum', today, '0.2'),
    urlEntry(site, '/datenschutz', today, '0.2'),
  ];

  for (const car of contents) {
    if (!car || car.status === false || car.status === 0) continue;
    const slug = car.slug || car.id;
    if (!slug) continue;
    const lastmod = car.created_at ? String(car.created_at).slice(0, 10) : today;
    entries.push(urlEntry(site, `/icerik/${encodeURIComponent(slug)}`, lastmod, '0.8'));
  }

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...entries,
    '</urlset>',
    '',
  ].join('\n');

  const robots = ['User-agent: *', 'Allow: /', 'Disallow: /api/\nDisallow: /panel', '', `Sitemap: ${site}/sitemap.xml`, ''].join('\n');

  fs.writeFileSync(path.join(distDir, 'sitemap.xml'), xml);
  fs.writeFileSync(path.join(distDir, 'robots.txt'), robots);
  console.log(`sitemap.xml (${entries.length} URL) ve robots.txt oluşturuldu → ${site}`);
}

main();
