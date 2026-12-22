import fs from 'fs';
import path from 'path';
import { createClient } from '@supabase/supabase-js';
import { verifyAdminToken } from './_admin.js';

// Vercel Serverless Function: /api/offers
export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;

  if (req.method === 'GET') {
    // Müşteri bilgileri (ad, e-posta, telefon) herkese açık olmamalı:
    // yalnızca ADMIN_API_TOKEN ile eşleşen Bearer token'a izin ver.
    // Panel oturumu (JWT) veya ADMIN_API_TOKEN kabul edilir.
    const adminToken = process.env.ADMIN_API_TOKEN;
    const auth = req.headers.authorization || '';
    const bearer = auth.startsWith('Bearer ') ? auth.slice(7) : '';
    const okStatic = Boolean(adminToken) && bearer === adminToken;
    if (!okStatic && !verifyAdminToken(bearer)) {
      return res.status(401).json({ error: 'Yetkisiz erişim.' });
    }
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 100, 1), 500);
    try {
      if (supabaseUrl && supabaseKey) {
        const supabase = createClient(supabaseUrl, supabaseKey);
        const { data, error } = await supabase
          .from('offers')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(limit);
        if (!error) return res.status(200).json(data || []);
      }

      const jsonPath = path.join(process.cwd(), 'yedekler', 'offers.json');
      if (fs.existsSync(jsonPath)) {
        const rows = JSON.parse(fs.readFileSync(jsonPath, 'utf-8'));
        return res.status(200).json(Array.isArray(rows) ? rows : []);
      }
      return res.status(200).json([]);
    } catch (err) {
      return res.status(500).json({ error: err.message });
    }
  }

  if (req.method === 'POST') {
    // Teklifler /api/generate-offer üzerinden (doğrulama + onay + hız sınırı ile) kaydedilir;
    // bu doğrudan ekleme ucu yalnızca yöneticiye açıktır.
    const auth = req.headers.authorization || '';
    if (!verifyAdminToken(auth.startsWith('Bearer ') ? auth.slice(7) : '')) {
      return res.status(401).json({ error: 'Yetkisiz erişim.' });
    }
    try {
      const body = Array.isArray(req.body) ? req.body[0] : (req.body || {});
      const offer = {
        id: body.id || `offer-${Date.now()}`,
        customer_name: body.customer_name || '',
        customer_email: body.customer_email || '',
        customer_phone: body.customer_phone || '',
        car_id: body.car_id || null,
        car_title: body.car_title || '',
        price: body.price ?? null,
        down_payment: body.down_payment ?? null,
        term_months: body.term_months ?? null,
        monthly_rate: body.monthly_rate ?? null,
        created_at: new Date().toISOString(),
      };

      if (supabaseUrl && supabaseKey) {
        const supabase = createClient(supabaseUrl, supabaseKey);
        const { data, error } = await supabase.from('offers').insert([offer]).select().single();
        if (!error && data) {
          return res.status(201).json(data);
        }
      }

      return res.status(201).json(offer);
    } catch (err) {
      return res.status(500).json({ error: err.message });
    }
  }

  return res.status(405).json({ error: 'Method Not Allowed' });
}
