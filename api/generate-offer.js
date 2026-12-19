import fs from 'fs';
import path from 'path';
import PDFDocument from 'pdfkit';
import nodemailer from 'nodemailer';
import { createClient } from '@supabase/supabase-js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader('Access-Control-Allow-Headers', 'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const data = req.body || {};
    const customer = data.customer || {};
    const car = data.car || {};

    const price = parseFloat(car.price || 0);
    const downPayment = parseFloat(car.down_payment || 0);
    const monthlyRate = parseFloat(car.monthly_rate || 0);
    const termMonths = parseInt(car.term_months || 48, 10);
    const interestRate = parseFloat(car.interest_rate || 3.8);

    const netLoan = Math.max(0, price - downPayment);
    const totalLoanPayment = monthlyRate * termMonths;
    const totalInterest = Math.max(0, totalLoanPayment - netLoan);
    const totalCost = totalLoanPayment + downPayment;
    const offerCode = `AR-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

    // 1. Generate PDF in memory (Warm Gallery editorial styling)
    const pdfBuffer = await new Promise((resolve, reject) => {
      const doc = new PDFDocument({ margin: 50, size: 'A4' });
      const buffers = [];
      doc.on('data', buffers.push.bind(buffers));
      doc.on('end', () => resolve(Buffer.concat(buffers)));
      doc.on('error', reject);

      // Register bundled Montserrat font if present (supports Turkish glyphs)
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

      // Top accent line
      doc.rect(0, 0, 595.28, 6).fill(ink);

      // Header
      doc.fontSize(20).font(fontBold).fillColor(ink).text('AUTORATEN', 50, 48);
      doc.fontSize(9).font(fontRegular).fillColor(accent).text('CURATED AUTOMOTIVE GALLERY', 50, 74);

      doc.fontSize(9).font(fontRegular).fillColor(muted).text('TEKLİF REFERANSI', 350, 50, { align: 'right', width: 195 });
      doc.fontSize(12).font(fontBold).fillColor(ink).text(offerCode, 350, 64, { align: 'right', width: 195 });

      doc.moveTo(50, 102).lineTo(545, 102).lineWidth(1).stroke(border);

      // Customer & Vehicle columns
      doc.fontSize(9).font(fontBold).fillColor(accent).text('MÜŞTERİ BİLGİLERİ', 50, 126);
      doc.fontSize(13).font(fontBold).fillColor(ink).text(customer.name || '—', 50, 144, { width: 220 });
      doc.fontSize(10).font(fontRegular).fillColor(muted).text(customer.email || '—', 50, 166, { width: 220 });
      doc.fontSize(10).font(fontRegular).fillColor(muted).text(customer.phone || '—', 50, 184, { width: 220 });

      doc.fontSize(9).font(fontBold).fillColor(accent).text('SEÇİLEN ARAÇ', 300, 126);
      doc.fontSize(13).font(fontBold).fillColor(ink).text(car.title || '—', 300, 144, { width: 245 });
      if (car.year || car.category) {
        doc.fontSize(10).font(fontRegular).fillColor(muted).text([car.year, car.category].filter(Boolean).join(' · '), 300, 168, { width: 245 });
      }

      // Financing table box
      doc.rect(50, 232, 495, 290).fillAndStroke('#FFFFFF', border);
      doc.rect(50, 232, 495, 40).fill(paper);
      doc.fontSize(11).font(fontBold).fillColor(ink).text('FİNANSMAN DETAYLARI', 68, 246);

      const rows = [
        ['Araç Satış Fiyatı', `€${price.toLocaleString('de-DE', { minimumFractionDigits: 2 })}`],
        ['Peşinat Tutarı', `€${downPayment.toLocaleString('de-DE', { minimumFractionDigits: 2 })}`],
        ['Net Finansman Tutarı', `€${netLoan.toLocaleString('de-DE', { minimumFractionDigits: 2 })}`],
        ['Vade Süresi', `${termMonths} Ay`],
        ['Yıllık Faiz Oranı', `%${interestRate}`],
        ['Toplam Faiz Maliyeti', `€${totalInterest.toLocaleString('de-DE', { minimumFractionDigits: 2 })}`],
        ['Toplam Geri Ödeme', `€${totalCost.toLocaleString('de-DE', { minimumFractionDigits: 2 })}`],
      ];

      let ry = 290;
      rows.forEach(([lbl, val], idx) => {
        doc.fontSize(10.5).font(fontRegular).fillColor(muted).text(lbl, 68, ry);
        doc.fontSize(10.5).font(fontBold).fillColor(ink).text(val, 260, ry, { align: 'right', width: 267 });
        if (idx < rows.length - 1) {
          doc.moveTo(68, ry + 21).lineTo(527, ry + 21).lineWidth(0.5).stroke(border);
        }
        ry += 32;
      });

      // Highlighted monthly rate box
      doc.rect(50, 548, 495, 86).fill(ink);
      doc.fontSize(9).font(fontBold).fillColor('#C8B28E').text('TAHMİNİ AYLIK TAKSİT', 72, 568);
      doc.fontSize(10).font(fontRegular).fillColor('#D6D1C7').text(`${termMonths} ay vadeli kişiye özel plan`, 72, 586);
      doc.fontSize(26).font(fontBold).fillColor('#F7F5F0').text(
        `€${monthlyRate.toLocaleString('de-DE', { minimumFractionDigits: 2 })}`,
        280,
        575,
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
        `AutoRaten · ${new Date().toLocaleDateString('tr-TR')} · ${offerCode}`,
        50,
        756,
        { align: 'center', width: 495 }
      );

      doc.end();
    });

    const safeCarName = (car.title || 'Arac').replace(/[^a-zA-Z0-9_-]+/g, '-').slice(0, 40);
    const filename = `AutoRaten-Teklif-${safeCarName}.pdf`;

    // 2. Insert into Supabase if configured
    let dbSaved = false;
    const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (supabaseUrl && supabaseServiceKey) {
      try {
        const supabase = createClient(supabaseUrl, supabaseServiceKey);
        const { error: insertError } = await supabase.from('offers').insert([{
          customer_name: customer.name,
          customer_email: customer.email,
          customer_phone: customer.phone,
          car_id: car.id,
          car_title: car.title,
          price: price || null,
          down_payment: downPayment || null,
          term_months: termMonths || null,
          monthly_rate: monthlyRate || null,
        }]);
        if (!insertError) dbSaved = true;
        else console.error('Supabase Insert Error:', insertError);
      } catch (dbErr) {
        console.error('Supabase error:', dbErr.message);
      }
    }

    // 3. Send Email with Nodemailer if SMTP is configured
    let emailSent = false;
    let emailError = null;
    const smtpUser = process.env.SMTP_USER;
    const smtpPass = process.env.SMTP_PASS;

    if (smtpUser && smtpPass && customer.email) {
      try {
        const transporter = nodemailer.createTransport({
          service: 'gmail',
          auth: { user: smtpUser, pass: smtpPass },
        });

        await transporter.sendMail({
          from: `"AutoRaten" <${smtpUser}>`,
          to: customer.email,
          subject: `AutoRaten Kişisel Teklifiniz: ${car.title || ''}`,
          text: `Sayın ${customer.name || 'Müşterimiz'},\n\n${car.title || 'Seçtiğiniz araç'} için hazırlanan kişisel finansman teklifiniz ekte yer almaktadır.\nReferans: ${offerCode}\n\nSaygılarımızla,\nAutoRaten Ekibi`,
          attachments: [
            { filename, content: pdfBuffer, contentType: 'application/pdf' },
          ],
        });
        emailSent = true;
      } catch (mailErr) {
        emailError = mailErr.message;
        console.error('SMTP Send Error:', mailErr);
      }
    }

    return res.status(200).json({
      success: true,
      emailSent,
      emailError,
      dbSaved,
      offerCode,
      filename,
      pdfBase64: pdfBuffer.toString('base64'),
      message: emailSent
        ? 'Teklif PDF olarak hazırlandı ve e-posta adresinize gönderildi.'
        : 'Teklif PDF olarak hazırlandı ve indiriliyor. (E-posta gönderimi için Vercel SMTP_USER / SMTP_PASS ayarları gereklidir.)',
    });
  } catch (error) {
    console.error('Generate Offer Error:', error);
    return res.status(500).json({ error: error.message || 'Internal Server Error' });
  }
}
