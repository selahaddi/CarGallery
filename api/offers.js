import fs from 'fs';
import path from 'path';
import { createClient } from '@supabase/supabase-js';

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
    const adminToken = process.env.ADMIN_API_TOKEN;
    const auth = req.headers.authorization || '';
    if (!adminToken || auth !== `Bearer ${adminToken}`) {
      return res.status(401).json({ error: 'Yetkisiz erişim.' });
    }
    try {
      if (supabaseUrl && supabaseKey) {
        const supabase = createClient(supabaseUrl, supabaseKey);
        const { data, error } = await supabase
          .from('offers')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(50);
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
