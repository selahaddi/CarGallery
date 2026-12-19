import fs from 'fs';
import path from 'path';
import PDFDocument from 'pdfkit';

async function loadCarCoverBuffer(car) {
  const candidates = [
    car?.image_url,
    ...(Array.isArray(car?.images) ? car.images : []),
  ].filter((u) => typeof u === 'string' && u.trim().length > 0);

  for (const rawUrl of candidates) {
    const trimmed = rawUrl.trim();
    try {
      if (trimmed.startsWith('/')) {
        const localPath = path.join(process.cwd(), 'public', trimmed.replace(/^\/+/, ''));
        if (fs.existsSync(localPath)) {
          return fs.readFileSync(localPath);
        }
      } else if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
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

export async function generateOfferPdf({ customer = {}, car = {}, offerCode }) {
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
    doc.fontSize(8.5).font(fontRegular).fillColor(accent).text('CURATED AUTOMOTIVE GALLERY', 50, 69);

    doc.fontSize(8.5).font(fontRegular).fillColor(muted).text('TEKLİF REFERANSI', 350, 46, { align: 'right', width: 195 });
    doc.fontSize(12).font(fontBold).fillColor(ink).text(code, 350, 60, { align: 'right', width: 195 });

    doc.moveTo(50, 94).lineTo(545, 94).lineWidth(1).stroke(border);

    // Left column: Customer info card
    doc.rect(50, 112, 232, 196).fillAndStroke('#FFFFFF', border);
    doc.fontSize(8.5).font(fontBold).fillColor(accent).text('MÜŞTERİ BİLGİLERİ', 66, 128);
    doc.fontSize(12.5).font(fontBold).fillColor(ink).text(customer.name || '—', 66, 148, { width: 200 });
    doc.fontSize(9.5).font(fontRegular).fillColor(muted).text('E-posta', 66, 192);
    doc.fontSize(10).font(fontRegular).fillColor(ink).text(customer.email || '—', 66, 206, { width: 200 });
    doc.fontSize(9.5).font(fontRegular).fillColor(muted).text('Telefon', 66, 238);
    doc.fontSize(10).font(fontRegular).fillColor(ink).text(customer.phone || '—', 66, 252, { width: 200 });

    // Right column: Vehicle info + Cover Photo
    doc.rect(296, 112, 249, 196).fillAndStroke('#FFFFFF', border);
    doc.fontSize(8.5).font(fontBold).fillColor(accent).text('SEÇİLEN ARAÇ', 310, 124);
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
    doc.fontSize(10.5).font(fontBold).fillColor(ink).text('FİNANSMAN DETAYLARI', 68, 340);

    const rows = [
      ['Araç Satış Fiyatı', `€${price.toLocaleString('de-DE', { minimumFractionDigits: 2 })}`],
      ['Peşinat Tutarı', `€${downPayment.toLocaleString('de-DE', { minimumFractionDigits: 2 })}`],
      ['Net Finansman Tutarı', `€${netLoan.toLocaleString('de-DE', { minimumFractionDigits: 2 })}`],
      ['Vade Süresi', `${termMonths} Ay`],
      ['Yıllık Faiz Oranı', `%${interestRate}`],
      ['Toplam Faiz Maliyeti', `€${totalInterest.toLocaleString('de-DE', { minimumFractionDigits: 2 })}`],
      ['Toplam Geri Ödeme', `€${totalCost.toLocaleString('de-DE', { minimumFractionDigits: 2 })}`],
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
    doc.fontSize(9).font(fontBold).fillColor('#C8B28E').text('TAHMİNİ AYLIK TAKSİT', 72, 620);
    doc.fontSize(10).font(fontRegular).fillColor('#D6D1C7').text(`${termMonths} ay vadeli kişiye özel plan`, 72, 638);
    doc.fontSize(26).font(fontBold).fillColor('#F7F5F0').text(
      `€${monthlyRate.toLocaleString('de-DE', { minimumFractionDigits: 2 })}`,
      280,
      627,
      { align: 'right', width: 243 }
    );

    // Footer
    doc.moveTo(50, 725).lineTo(545, 725).lineWidth(0.5).stroke(border);
    doc.fontSize(8.5).font(fontRegular).fillColor(muted).text(
      'Bu belge bilgilendirme amaçlı hazırlanmıştır ve bağlayıcı kredi sözleşmesi yerine geçmez.',
      50,
      740,
      { align: 'center', width: 495 }
    );
    doc.text(
      `AutoRaten · ${new Date().toLocaleDateString('tr-TR')} · ${code}`,
      50,
      756,
      { align: 'center', width: 495 }
    );

    doc.end();
  });

  const safeCarName = (car.title || 'Arac').replace(/[^a-zA-Z0-9_-]+/g, '-').slice(0, 40);
  const filename = `AutoRaten-Teklif-${safeCarName}.pdf`;

  return { pdfBuffer, filename, offerCode: code };
}
