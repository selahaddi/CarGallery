# AutoRaten — Premium Otomobil Galerisi & Finansman

Almanya merkezli, Avrupa genelindeki müşterilere (DE, FR, TR, EN) hitap eden lüks araç galerisi.
Ziyaretçiler araçları inceler, aylık taksit planını hesaplar ve kendi dilinde anında PDF teklif alır.

## Mimari

| Katman | Teknoloji | Konum |
|---|---|---|
| Vitrin sitesi | React 19, Vite, Tailwind, framer-motion | `src/`, `index.html` |
| Yönetim paneli | React (ayrı giriş noktası) | `src/panel/`, `panel.html` |
| Yerel API | Express 5 + SQLite (better-sqlite3), JWT | `server/` |
| Vercel API | Serverless fonksiyonlar (salt okunur JSON + Supabase) | `api/` |
| PDF teklif | pdfkit (DE/EN/FR/TR) | `api/_pdfOffer.js` |

## Kurulum

```bash
npm install
npm run seed      # (ilk kurulum) örnek araçlar ve yönetici hesabı
npm run server    # API → http://127.0.0.1:5005
npm run dev       # Vitrin → http://localhost:5173
npm run panel     # Panel  → http://localhost:5174
```

Tümünü tek seferde başlatmak için: `./hepsini_baslat.sh`

## Ortam değişkenleri

| Değişken | Nerede | Açıklama |
|---|---|---|
| `JWT_SECRET` | Yerel API | Panel oturum anahtarı. **Production'da zorunlu.** |
| `ADMIN_API_TOKEN` | Vercel | `GET /api/offers` için Bearer token (müşteri verisi) |
| `SITE_URL` | Derleme | Sitemap/robots için alan adı (ör. `https://www.autoraten.de`) |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Vercel | Tekliflerin kaydı (isteğe bağlı) |
| `SMTP_USER`, `SMTP_PASS` | Vercel | Teklifin e-postayla gönderimi (isteğe bağlı) |

## Diller

- Varsayılan dil **Almanca**; tarayıcı dili DE/EN/FR/TR ise otomatik seçilir, `?lang=xx` ile zorlanabilir.
- Arayüz metinleri: `src/translations.js` (eksik anahtar → İngilizce → Türkçe).
- Araç açıklamaları Türkçe girilir, diğer dillere otomatik çevrilip önbelleğe alınır (`/api/translate`).
- Yeni araç ekledikten sonra `npm run server` açıkken `npm run translations` çalıştırın: çeviriler `yedekler/translations_cache.json` dosyasına aktarılır ve canlıda (Vercel) kullanılır. Ücretsiz çeviri servisinin günlük sınırı dolarsa kalanlar ertesi gün tamamlanır.
- Fiyatlar her dilde Euro, biçim dile göre (`185.000 €`, `185 000 €`, `€185.000`).

## Derleme & SEO

```bash
npm run build         # dist/ + sitemap.xml + robots.txt
npm run build:panel   # dist-panel/
```

Her araç sayfası başlık, açıklama, Open Graph, `hreflang` alternatifleri ve schema.org `Car` verisi üretir.

## Güvenlik notları

- Yazma uçları (`/api/contents*`, `/api/upload`), teklif listesi ve canlı akış JWT ister.
- Teklif formu: IP başına 10 dakikada 5 istek sınırı + gizli bot tuzağı alanı.
- Yüklemeler yalnızca görsel (JPG/PNG/WEBP/GIF/AVIF, en fazla 15 MB).

## Klasörler

- `yedekler/` — SQLite'tan dışa aktarılan JSON/CSV (Vercel API bu dosyaları okur)
- `scripts/` — sitemap üretimi, statik sayfa üretimi, Python PDF sunucusu (eski)
- `arsiv/` — eski tasarım prototipleri ve statik HTML çıktısı (canlıya yüklenmez)

## Canlı yönetim paneli

Panel ana siteyle birlikte `https://cargalleryprofi.vercel.app/panel` adresinde yayınlanır. Vercel fonksiyonları `api/auth.js`, `api/contents.js` ve `api/upload.js` üzerinden çalışır.

Kurulum adımları ve site sahibinin yapması gerekenler: [docs/YAPILACAKLAR.md](docs/YAPILACAKLAR.md).
