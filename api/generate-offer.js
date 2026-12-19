import nodemailer from 'nodemailer';
import { createClient } from '@supabase/supabase-js';
import { generateOfferPdf } from './_pdfOffer.js';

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

    // 1. Generate Warm Gallery PDF with vehicle cover image
    const { pdfBuffer, filename, offerCode } = await generateOfferPdf({ customer, car });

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
        : 'Teklif PDF belgeniz indiriliyor.',
    });
  } catch (error) {
    console.error('Generate Offer Error:', error);
    return res.status(500).json({ error: error.message || 'Internal Server Error' });
  }
}
