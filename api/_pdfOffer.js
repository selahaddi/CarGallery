import fs from 'fs';
import path from 'path';
import PDFDocument from 'pdfkit';

// İstemciden gelen URL'ler sunucu tarafından çekildiği için (SSRF) yalnızca
// herkese açık https adreslerine izin verilir; localhost ve IP adresleri reddedilir.
function isSafeRemoteImageUrl(raw) {
  try {
    const u = new URL(raw);
    if (u.protocol !== 'https:') return false;
    const host = u.hostname.toLowerCase();
    if (host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) return false;
    if (/^[\d.]+$/.test(host) || host.includes(':') || host.startsWith('[')) return false;
    return true;
  } catch {
    return false;
  }
}

async function loadCarCoverBuffer(car) {
  const candidates = [
    car?.image_url,
    ...(Array.isArray(car?.images) ? car.images : []),
  ].filter((u) => typeof u === 'string' && u.trim().length > 0);

  for (const rawUrl of candidates) {
    const trimmed = rawUrl.trim();
    try {
      if (trimmed.startsWith('/')) {
        const publicDir = path.join(process.cwd(), 'public');
        const localPath = path.resolve(publicDir, trimmed.replace(/^\/+/, ''));
        if (localPath.startsWith(publicDir + path.sep) && fs.existsSync(localPath)) {
          return fs.readFileSync(localPath);
        }
      } else if (isSafeRemoteImageUrl(trimmed)) {
        const resp = await fetch(trimmed, { signal: AbortSignal.timeout(4000) });
        if (resp.ok) {
          const arr = await resp.arrayBuffer();
          return Buffer.from(arr);
        }
      }
    } catch {
      // Try next candidate
    }
  }
  return null;
}

// PDF ve e-posta metinleri: müşteri sitede hangi dili seçtiyse o dilde hazırlanır
export const OFFER_I18N = {
  de: {
    locale: 'de-DE', tagline: 'KURATIERTE AUTOMOBILGALERIE', ref: 'ANGEBOTSNUMMER', customer: 'KUNDENDATEN',
    email: 'E-Mail', phone: 'Telefon', vehicle: 'AUSGEWÄHLTES FAHRZEUG', financing: 'FINANZIERUNGSDETAILS',
    price: 'Fahrzeugpreis', down: 'Anzahlung', net: 'Nettodarlehensbetrag', term: 'Laufzeit',
    months: (n) => `${n} Monate`, rate: 'Sollzins p. a.', totalInterest: 'Gesamtzinsen', totalCost: 'Gesamtbetrag',
    monthly: 'VORAUSSICHTLICHE MONATSRATE', plan: (n) => `Individueller Plan mit ${n} Monaten Laufzeit`,
    disclaimer: 'Dieses Dokument dient ausschließlich der Information und ersetzt keinen verbindlichen Kreditvertrag.',
    file: 'Angebot', mailSubject: (t) => `Ihr persönliches AutoRaten-Angebot: ${t}`,
    mailBody: (name, title, code) => `Sehr geehrte/r ${name || 'Kundin, Kunde'},\n\nim Anhang finden Sie Ihr persönliches Finanzierungsangebot für ${title || 'Ihr Wunschfahrzeug'}.\nReferenz: ${code}\n\nMit freundlichen Grüßen\nIhr AutoRaten-Team`,
    mailDone: 'Ihr Angebot wurde als PDF erstellt und an Ihre E-Mail-Adresse gesendet.', mailDownload: 'Ihr Angebot wird als PDF heruntergeladen.',
  },
  en: {
    locale: 'en-IE', tagline: 'CURATED AUTOMOTIVE GALLERY', ref: 'OFFER REFERENCE', customer: 'CUSTOMER DETAILS',
    email: 'Email', phone: 'Phone', vehicle: 'SELECTED VEHICLE', financing: 'FINANCING DETAILS',
    price: 'Vehicle price', down: 'Down payment', net: 'Net loan amount', term: 'Term',
    months: (n) => `${n} months`, rate: 'Annual interest rate', totalInterest: 'Total interest', totalCost: 'Total repayment',
    monthly: 'ESTIMATED MONTHLY RATE', plan: (n) => `Personal plan over ${n} months`,
    disclaimer: 'This document is for information purposes only and does not constitute a binding credit agreement.',
    file: 'Offer', mailSubject: (t) => `Your personal AutoRaten offer: ${t}`,
    mailBody: (name, title, code) => `Dear ${name || 'Customer'},\n\nPlease find attached your personal financing offer for ${title || 'your selected vehicle'}.\nReference: ${code}\n\nKind regards,\nThe AutoRaten Team`,
    mailDone: 'Your offer has been prepared as a PDF and sent to your email address.', mailDownload: 'Your offer PDF is downloading.',
  },
  fr: {
    locale: 'fr-FR', tagline: 'GALERIE AUTOMOBILE SÉLECTIONNÉE', ref: "RÉFÉRENCE DE L'OFFRE", customer: 'INFORMATIONS CLIENT',
    email: 'E-mail', phone: 'Téléphone', vehicle: 'VÉHICULE SÉLECTIONNÉ', financing: 'DÉTAILS DU FINANCEMENT',
    price: 'Prix du véhicule', down: 'Apport', net: 'Montant financé', term: 'Durée',
    months: (n) => `${n} mois`, rate: "Taux d'intérêt annuel", totalInterest: 'Intérêts totaux', totalCost: 'Montant total remboursé',
    monthly: 'MENSUALITÉ ESTIMÉE', plan: (n) => `Plan personnalisé sur ${n} mois`,
    disclaimer: "Ce document est fourni à titre informatif et ne constitue pas un contrat de crédit contraignant.",
    file: 'Offre', mailSubject: (t) => `Votre offre AutoRaten personnalisée : ${t}`,
    mailBody: (name, title, code) => `Bonjour ${name || ''},\n\nVous trouverez ci-joint votre offre de financement personnalisée pour ${title || 'le véhicule choisi'}.\nRéférence : ${code}\n\nCordialement,\nL'équipe AutoRaten`,
    mailDone: 'Votre offre a été préparée en PDF et envoyée à votre adresse e-mail.', mailDownload: 'Votre offre PDF est en cours de téléchargement.',
  },
  tr: {
    locale: 'tr-TR', tagline: 'CURATED AUTOMOTIVE GALLERY', ref: 'TEKLİF REFERANSI', customer: 'MÜŞTERİ BİLGİLERİ',
    email: 'E-posta', phone: 'Telefon', vehicle: 'SEÇİLEN ARAÇ', financing: 'FİNANSMAN DETAYLARI',
    price: 'Araç Satış Fiyatı', down: 'Peşinat Tutarı', net: 'Net Finansman Tutarı', term: 'Vade Süresi',
    months: (n) => `${n} Ay`, rate: 'Yıllık Faiz Oranı', totalInterest: 'Toplam Faiz Maliyeti', totalCost: 'Toplam Geri Ödeme',
    monthly: 'TAHMİNİ AYLIK TAKSİT', plan: (n) => `${n} ay vadeli kişiye özel plan`,
    disclaimer: 'Bu belge bilgilendirme amaçlı hazırlanmıştır ve bağlayıcı kredi sözleşmesi yerine geçmez.',
    file: 'Teklif', mailSubject: (t) => `AutoRaten Kişisel Teklifiniz: ${t}`,
    mailBody: (name, title, code) => `Sayın ${name || 'Müşterimiz'},\n\n${title || 'Seçtiğiniz araç'} için hazırlanan kişisel finansman teklifiniz ekte yer almaktadır.\nReferans: ${code}\n\nSaygılarımızla,\nAutoRaten Ekibi`,
    mailDone: 'Teklif PDF olarak hazırlandı ve e-posta adresinize gönderildi.', mailDownload: 'Teklif PDF belgeniz indiriliyor.',
  },
};

export function getOfferTexts(lang) {
  return OFFER_I18N[lang] || OFFER_I18N.de;
}

export async function generateOfferPdf({ customer = {}, car = {}, offerCode }) {
  const L = getOfferTexts(customer.language);
  // fr-FR binlik ayracı olarak dar boşluk (U+202F) kullanır; Montserrat'ta bu glif yok
  const pdfSafe = (str) => str.replace(/\u202f/g, '\u00a0');
  const money = (n) =>
    pdfSafe(new Intl.NumberFormat(L.locale, { style: 'currency', currency: 'EUR', minimumFractionDigits: 2 }).format(n));
  const price = parseFloat(car.price || 0);
  const downPayment = parseFloat(car.down_payment || 0);
  const monthlyRate = parseFloat(car.monthly_rate || 0);
  const termMonths = parseInt(car.term_months || 48, 10);
  const interestRate = parseFloat(car.interest_rate || 3.8);

  const netLoan = Math.max(0, price - downPayment);
  const totalLoanPayment = monthlyRate * termMonths;
  const totalInterest = Math.max(0, totalLoanPayment - netLoan);
  const totalCost = totalLoanPayment + downPayment;
  const code =
    offerCode || `AR-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

  const coverBuffer = await loadCarCoverBuffer(car);

  const pdfBuffer = await new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    const buffers = [];
    doc.on('data', buffers.push.bind(buffers));
    doc.on('end', () => resolve(Buffer.concat(buffers)));
    doc.on('error', reject);

    const regularFontPath = path.join(process.cwd(), 'scripts', 'Montserrat-Regular.ttf');
    const boldFontPath = path.join(process.cwd(), 'scripts', 'Montserrat-Bold.ttf');
    let fontRegular = 'Helvetica';
    let fontBold = 'Helvetica-Bold';
    if (fs.existsSync(regularFontPath) && fs.existsSync(boldFontPath)) {
      try {
        doc.registerFont('AR-Regular', regularFontPath);
        doc.registerFont('AR-Bold', boldFontPath);
        fontRegular = 'AR-Regular';
        fontBold = 'AR-Bold';
      } catch {
        // Fallback to Helvetica
      }
    }

    const ink = '#111110';
    const accent = '#8F754F';
    const muted = '#6B6860';
    const border = '#E5E1D8';
    const paper = '#F7F5F0';
    const frameBg = '#EFECE6';

    // Top bar
    doc.rect(0, 0, 595.28, 6).fill(ink);

    // Brand & Offer Ref
    doc.fontSize(20).font(fontBold).fillColor(ink).text('AUTORATEN', 50, 44);
    doc.fontSize(8.5).font(fontRegular).fillColor(accent).text(L.tagline, 50, 69);

    doc.fontSize(8.5).font(fontRegular).fillColor(muted).text(L.ref, 350, 46, { align: 'right', width: 195 });
    doc.fontSize(12).font(fontBold).fillColor(ink).text(code, 350, 60, { align: 'right', width: 195 });

    doc.moveTo(50, 94).lineTo(545, 94).lineWidth(1).stroke(border);

    // Left column: Customer info card
    doc.rect(50, 112, 232, 196).fillAndStroke('#FFFFFF', border);
    doc.fontSize(8.5).font(fontBold).fillColor(accent).text(L.customer, 66, 128);
    doc.fontSize(12.5).font(fontBold).fillColor(ink).text(customer.name || '—', 66, 148, { width: 200 });
    doc.fontSize(9.5).font(fontRegular).fillColor(muted).text(L.email, 66, 192);
    doc.fontSize(10).font(fontRegular).fillColor(ink).text(customer.email || '—', 66, 206, { width: 200 });
    doc.fontSize(9.5).font(fontRegular).fillColor(muted).text(L.phone, 66, 238);
    doc.fontSize(10).font(fontRegular).fillColor(ink).text(customer.phone || '—', 66, 252, { width: 200 });

    // Right column: Vehicle info + Cover Photo
    doc.rect(296, 112, 249, 196).fillAndStroke('#FFFFFF', border);
    doc.fontSize(8.5).font(fontBold).fillColor(accent).text(L.vehicle, 310, 124);
    doc.fontSize(11.5).font(fontBold).fillColor(ink).text(car.title || '—', 310, 138, {
      width: 221,
      height: 18,
      ellipsis: true,
    });
    const metaLine = [car.year, car.category].filter(Boolean).join(' · ');
    if (metaLine) {
      doc.fontSize(8.5).font(fontRegular).fillColor(muted).text(metaLine, 310, 155, {
        width: 221,
        ellipsis: true,
      });
    }

    // Vehicle Cover Photo Frame
    const imgBoxX = 310;
    const imgBoxY = 172;
    const imgBoxW = 221;
    const imgBoxH = 122;
    doc.rect(imgBoxX, imgBoxY, imgBoxW, imgBoxH).fillAndStroke(frameBg, border);

    if (coverBuffer) {
      try {
        doc.image(coverBuffer, imgBoxX + 4, imgBoxY + 4, {
          fit: [imgBoxW - 8, imgBoxH - 8],
          align: 'center',
          valign: 'center',
        });
      } catch {
        // Ignore corrupt/unsupported image
      }
    }

    // Financing Details Box
    doc.rect(50, 328, 495, 254).fillAndStroke('#FFFFFF', border);
    doc.rect(50, 328, 495, 36).fill(paper);
    doc.fontSize(10.5).font(fontBold).fillColor(ink).text(L.financing, 68, 340);

    const rows = [
      [L.price, money(price)],
      [L.down, money(downPayment)],
      [L.net, money(netLoan)],
      [L.term, L.months(termMonths)],
      [L.rate, pdfSafe(new Intl.NumberFormat(L.locale, { style: 'percent', maximumFractionDigits: 2 }).format(interestRate / 100))],
      [L.totalInterest, money(totalInterest)],
      [L.totalCost, money(totalCost)],
    ];

    let ry = 378;
    rows.forEach(([lbl, val], idx) => {
      doc.fontSize(10).font(fontRegular).fillColor(muted).text(lbl, 68, ry);
      doc.fontSize(10).font(fontBold).fillColor(ink).text(val, 260, ry, { align: 'right', width: 267 });
      if (idx < rows.length - 1) {
        doc.moveTo(68, ry + 19).lineTo(527, ry + 19).lineWidth(0.5).stroke(border);
      }
      ry += 28;
    });

    // Monthly Rate Highlight Box
    doc.rect(50, 602, 495, 82).fill(ink);
    doc.fontSize(9).font(fontBold).fillColor('#C8B28E').text(L.monthly, 72, 620);
    doc.fontSize(10).font(fontRegular).fillColor('#D6D1C7').text(L.plan(termMonths), 72, 638);
    doc.fontSize(26).font(fontBold).fillColor('#F7F5F0').text(
      money(monthlyRate),
      280,
      627,
      { align: 'right', width: 243 }
    );

    // Footer
    doc.moveTo(50, 725).lineTo(545, 725).lineWidth(0.5).stroke(border);
    doc.fontSize(8.5).font(fontRegular).fillColor(muted).text(
      L.disclaimer,
      50,
      740,
      { align: 'center', width: 495 }
    );
    doc.text(
      `AutoRaten · ${new Date().toLocaleDateString(L.locale)} · ${code}`,
      50,
      756,
      { align: 'center', width: 495 }
    );

    doc.end();
  });

  const safeCarName = (car.title || 'Arac').replace(/[^a-zA-Z0-9_-]+/g, '-').slice(0, 40);
  const filename = `AutoRaten-${L.file}-${safeCarName}.pdf`;

  return { pdfBuffer, filename, offerCode: code };
}
