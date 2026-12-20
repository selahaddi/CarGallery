import nodemailer from 'nodemailer';
import { createClient } from '@supabase/supabase-js';
import { generateOfferPdf, getOfferTexts } from './_pdfOffer.js';
import { checkRateLimit, getClientIp, isHoneypotTripped } from './_rateLimit.js';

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

    if (isHoneypotTripped(data)) {
      return res.status(200).json({ success: true });
    }

    // SMTP açıkken formun keyfi adreslere e-posta göndermek için kötüye kullanılmasını engeller
    const rate = checkRateLimit(`offer:${getClientIp(req)}`, { limit: 5, windowMs: 10 * 60 * 1000 });
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      return res.status(429).json({ error: 'Too many requests', code: 'rate_limited' });
    }

    const price = parseFloat(car.price || 0);
    const downPayment = parseFloat(car.down_payment || 0);
    const monthlyRate = parseFloat(car.monthly_rate || 0);
    const termMonths = parseInt(car.term_months || 48, 10);

    const emailOk = typeof customer.email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email) && customer.email.length <= 254;
    const nameOk = typeof customer.name === 'string' && customer.name.trim().length > 0 && customer.name.length <= 120;
    const phoneOk = typeof customer.phone === 'string' && customer.phone.replace(/\D/g, '').length >= 10 && customer.phone.length <= 30;
    if (!emailOk || !nameOk || !phoneOk) {
      return res.status(400).json({ error: 'Geçerli bir ad, e-posta ve telefon numarası giriniz.' });
    }
    // DSGVO: Datenschutz onayı olmadan kişisel veri işlenmez
    if (data.consent !== true) {
      return res.status(400).json({ error: 'Consent required', code: 'consent_required' });
    }

    const L = getOfferTexts(customer.language);

    // 1. Generate Warm Gallery PDF with vehicle cover image
    const { pdfBuffer, filename, offerCode } = await generateOfferPdf({ customer, car });

    // 2. Insert into Supabase if configured
    let dbSaved = false;
    const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;

    if (supabaseUrl && supabaseServiceKey) {
      try {
        const supabase = createClient(supabaseUrl, supabaseServiceKey);
        const baseRow = {
          customer_name: customer.name,
          customer_email: customer.email,
          customer_phone: customer.phone,
          car_id: car.id,
          car_title: car.title,
          price: price || null,
          down_payment: downPayment || null,
          term_months: termMonths || null,
          monthly_rate: monthlyRate || null,
        };
        // DSGVO ispatı için onay zamanı; Supabase tablosunda sütun yoksa onsuz tekrar dene
        let { error: insertError } = await supabase.from('offers').insert([{
          ...baseRow,
          consent_at: new Date().toISOString(),
          language: typeof customer.language === 'string' ? customer.language.slice(0, 5) : null,
        }]);
        if (insertError && /column/i.test(insertError.message || '')) {
          console.warn('Supabase offers tablosunda consent_at/language sütunu yok; onsuz kaydediliyor.');
          ({ error: insertError } = await supabase.from('offers').insert([baseRow]));
        }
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
          subject: L.mailSubject(car.title || ''),
          text: L.mailBody(customer.name, car.title, offerCode),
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
      message: emailSent ? L.mailDone : L.mailDownload,
    });
  } catch (error) {
    console.error('Generate Offer Error:', error);
    return res.status(500).json({ error: error.message || 'Internal Server Error' });
  }
}
