# Yapılacaklar (site sahibi)

Bunları kod tarafında yapamıyorum: hesap erişimi veya şirket bilgisi gerekiyor. Sıra önemlidir.

---

## 1. ACİL: Sızan Supabase anahtarını yenile (5 dk)

`yedek_al.js` dosyasında Supabase **service_role** anahtarı açık yazılıydı ve GitHub deposu **herkese açık**. Bu anahtar tüm satır güvenliği kurallarını atlar. Anahtarı bilen herkes müşteri tekliflerini okuyabilir, silebilir veya değiştirebilir.

Koddan kaldırıldı, ancak git geçmişinde duruyor. Tek gerçek çözüm anahtarı geçersiz kılmak.

1. https://supabase.com/dashboard adresinde projeyi aç (`pqwvloxinvbxiaiwalcg`).
2. **Project Settings → API Keys** bölümüne git.
   - **"Publishable and secret API keys"** sekmesinde yeni bir **secret key** (`sb_secret_…`) oluştur ve kopyala.
   - **"Legacy API keys"** sekmesinde **"Disable JWT-based API keys"** ile eski `anon` ve `service_role` anahtarlarını kapat. Sızan anahtar bu adımda ölür.
   - Eski anahtar sistemini kullanmaya devam etmek istersen: **JWT Keys → Rotate** (veya "Generate new JWT secret"). Bu durumda yeni `anon` ve `service_role` değerlerini kopyala.
3. Vercel'de **car-gallery → Settings → Environment Variables** bölümüne git:
   - `SUPABASE_SERVICE_ROLE_KEY` değerini yeni secret key ile değiştir.
   - Eski JWT anahtarlarını yenilediysen `VITE_SUPABASE_ANON_KEY` değerini de güncelle.
4. Vercel'de **Deployments → en üstteki → ⋯ → Redeploy** yap. Değişken değişikliği ancak yeni dağıtımla etkinleşir.

## 2. ACİL: Depoyu gizli yap

Depoda müşteri adları, e-postaları ve telefonları vardı: teklif yedekleri, SQLite dosyası, düğün ve misafir listeleri. Bu dosyaları depodan çıkardım, ancak **geçmişte hâlâ görünüyorlar**.

- GitHub'da **CarGallery → Settings → General → Danger Zone → Change visibility → Private** yap. Vercel bağlantısı etkilenmez.
- Geçmişi tamamen temizlemek istersen `git filter-repo` ile yapılabilir (ayrıca istenirse yaparım). Bu, depoyu klonlamış herkesin yeniden klonlamasını gerektirir.
- **DSGVO notu:** Kişisel veriler bir süre herkese açık kaldı. Art. 33 DSGVO gereği, risk varsa 72 saat içinde veri koruma makamına bildirim gerekebilir. Bunu bir hukukçuyla değerlendir.

## 3. Supabase kurulumu: canlı panelin kayıt yapabilmesi için (2 dk)

1. Supabase'de **SQL Editor → New query** aç.
2. Depodaki `supabase/panel_kurulum.sql` dosyasının tamamını yapıştırıp **Run**'a bas.

Bu SQL şunları yapar:
- `contents` tablosunu hazırlar ve eksik sütunları ekler.
- Sitedeki 11 aracı aktarır.
- Supabase'de olup sitede olmayan eski kayıtları **silmez**, yalnızca gizler.
- `offers` tablosuna `consent_at` ve `language` sütunlarını ekler.
- Tablolarda satır güvenliğini (RLS) açar. Böylece herkese açık anon anahtarla müşteri verisi okunamaz.
- `panel_meta` işaretini koyar.

Sonrasında:
- Yaklaşık 30 saniye içinde canlı site araçları Supabase'den okumaya başlar.
- Panelde ekle, düzenle, sil ve fotoğraf yükle çalışır. Fotoğraflar Supabase Storage'daki `car-images` kovasına gider; kova ilk yüklemede otomatik oluşur.

SQL birden fazla kez çalıştırılabilir. Güncel araç listesiyle yeniden üretmek için: `npm run supabase:sql`.

> SQL çalıştırılana kadar panelde giriş ve görüntüleme çalışır. Kaydetmeye çalışınca "Supabase kurulumu tamamlanmalı" uyarısı çıkar. Canlı site bu süre boyunca eskisi gibi çalışır.

## 4. Impressum bilgileri (yasal zorunluluk)

`src/legal/companyInfo.js` dosyasındaki boş (`null`) alanları doldur. Doldurulana kadar canlı sayfada kırmızı **"BITTE AUSFÜLLEN"** yazıları görünür. Eksik Impressum Almanya'da ihtar (Abmahnung) sebebidir.

| Alan | Örnek |
|---|---|
| `street`, `postalCode`, `city` | Musterstraße 1, 10115 Berlin |
| `managingDirectors` | `['Ad Soyad']` |
| `phone`, `email` | Müşterinin ulaşabileceği iletişim bilgileri |
| `registerCourt`, `registerNumber` | Amtsgericht Berlin-Charlottenburg, HRB 123456 |
| `vatId` | DE123456789 |
| `contentResponsible` | İçerikten sorumlu kişi ve adresi (§18 Abs. 2 MStV) |
| `creditPermit`, `supervisoryAuthority` | Kredi aracılığı yapılıyorsa §34c GewO izni ve yetkili makam |

Dosyayı bana gönderirsen veya bilgileri yazarsan ben de doldurabilirim.

## 5. Veri işleme sözleşmeleri (AVV / DPA)

Datenschutz metni bu hizmetleri sayıyor. Her biri için sözleşmenin kabul edilmiş olması gerekir:

- **Vercel:** Dashboard → Settings → Legal'den DPA kabul edilir.
- **Supabase:** Dashboard → Organization → Legal Documents → DPA. Ayrıca **Settings → General**'de veritabanı bölgesine bak; AB bölgesi (Frankfurt `eu-central-1`) tercih edilir.
- **E-posta:** Teklif e-postaları `SMTP_USER` ile Gmail üzerinden gidiyor. Kişisel bir @gmail.com hesabı ticari kullanım ve DSGVO için uygun değil. Google Workspace (AVV ile) veya Alman bir sağlayıcı (IONOS, Strato, mailbox.org) kullanılmalı. Hesap değişince Vercel'de `SMTP_USER` ve `SMTP_PASS` değerlerini güncelle.

## 6. Hukuki kontrol

Impressum ve Datenschutz metinleri iyi bir taslaktır, ancak avukat veya IT-Recht Kanzlei gibi bir hizmet tarafından kontrol edilmelidir. Bu özellikle finansman ve kredi aracılığı bilgileri için önemli.

## 7. Çeviriler (isteğe bağlı)

Fransızca araç açıklamalarının bir kısmı çevrilemedi, çünkü ücretsiz çeviri servisinin günlük sınırı doldu. Yerel sunucu açıkken (`npm run server`) şunu çalıştır:

```
npm run translations
```

Çıkan `yedekler/translations_cache.json` değişikliğini commit edip push et.

---

## Yönetim paneli

- **Adres:** https://cargalleryprofi.vercel.app/panel
- **Giriş adı:** `admin@autoraten.panel`
- **Şifre:** Sana ayrıca verildi; depoda saklanmaz. Bir şifre yöneticisine kaydet.

**Şifreyi değiştirmek için:**

```
node -e "console.log(require('bcryptjs').hashSync(process.argv[1], 12))" 'YeniGüçlüŞifre'
```

Çıkan değeri Vercel'de `ADMIN_PASSWORD_HASH` olarak kaydet ve Redeploy yap.

**Tüm oturumları kapatmak için:** Vercel'de `JWT_SECRET` değerini yeni rastgele bir değerle değiştir ve Redeploy yap.

**Canlı paneldeki farklar (yerel panele göre):**
- Yeni teklifler anlık düşmez; sayfa yenilenince görünür.
- Yeni eklenen araçlar site haritasına (`sitemap.xml`) bir sonraki dağıtımda girer.
