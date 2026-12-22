import jwt from 'jsonwebtoken';
import { createClient } from '@supabase/supabase-js';

/**
 * Vercel üzerindeki yönetim paneli için ortak yardımcılar.
 *
 * Gerekli ortam değişkenleri (Vercel → Settings → Environment Variables):
 *   ADMIN_EMAIL, ADMIN_PASSWORD_HASH (bcrypt), JWT_SECRET
 *   VITE_SUPABASE_URL (veya SUPABASE_URL), SUPABASE_SERVICE_ROLE_KEY
 */

export const CONTENT_COLUMNS = [
  'title', 'slug', 'summary', 'body', 'image_url', 'category', 'status', 'tags',
  'year', 'mileage', 'price', 'down_payment', 'monthly_rate', 'interest_rate',
  'term_months', 'min_term_months', 'max_term_months', 'phone', 'features', 'images', 'sort_order',
];

export function setCors(res, methods = 'GET, POST, PUT, DELETE, OPTIONS') {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', methods);
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
}

export function getAdminSupabase() {
  const url = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

export function signAdminToken(email) {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET tanımlı değil');
  return jwt.sign({ id: 'vercel-admin', email }, secret, { expiresIn: '7d' });
}

export function verifyAdminToken(token) {
  const secret = process.env.JWT_SECRET;
  if (!secret || !token) return null;
  try {
    return jwt.verify(token, secret);
  } catch {
    return null;
  }
}

/** Geçerli yönetici oturumu yoksa 401 döner ve null verir. */
export function requireAdmin(req, res) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  const decoded = verifyAdminToken(token);
  if (!decoded) {
    res.status(401).json({ error: 'Oturum geçersiz veya süresi dolmuş. Lütfen yeniden giriş yapın.' });
    return null;
  }
  return decoded;
}

/**
 * Supabase'deki araç tablosu panel için hazırlandı mı?
 * supabase/panel_kurulum.sql çalıştırıldığında panel_meta tablosuna işaret konur.
 * Hazır değilse site yedekler/contents.json dosyasını kullanmaya devam eder.
 */
let readyCache = { value: false, at: 0 };
export async function isSupabaseContentReady(supabase) {
  if (!supabase) return false;
  if (Date.now() - readyCache.at < 30_000) return readyCache.value;
  let value = false;
  try {
    const { data, error } = await supabase
      .from('panel_meta')
      .select('value')
      .eq('key', 'contents_synced')
      .maybeSingle();
    value = !error && Boolean(data);
  } catch {
    value = false;
  }
  readyCache = { value, at: Date.now() };
  return value;
}

/** Panelden gelen gövdeyi yalnızca bilinen sütunlarla, doğru tiplerle temizler. */
export function sanitizeContent(body, { partial = false } = {}) {
  const out = {};
  for (const col of CONTENT_COLUMNS) {
    if (body[col] === undefined) continue;
    let v = body[col];
    if (['tags', 'features', 'images'].includes(col)) {
      if (typeof v === 'string') {
        try { v = JSON.parse(v); } catch { v = v.split('\n').map((s) => s.trim()).filter(Boolean); }
      }
      if (!Array.isArray(v)) v = [];
    } else if (col === 'status') {
      v = !(v === false || v === 0 || v === '0' || v === 'false');
    } else if (['year', 'mileage', 'price', 'down_payment', 'monthly_rate', 'interest_rate',
      'term_months', 'min_term_months', 'max_term_months', 'sort_order'].includes(col)) {
      v = v === '' || v === null ? null : Number(v);
      if (Number.isNaN(v)) v = null;
    } else if (v !== null) {
      v = String(v);
    }
    out[col] = v;
  }
  if (!partial) {
    if (!out.slug && out.title) {
      out.slug = out.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || `car-${Date.now()}`;
    }
    if (out.status === undefined) out.status = true;
    if (out.min_term_months == null) out.min_term_months = 12;
    if (out.max_term_months == null) out.max_term_months = 72;
    for (const col of ['tags', 'features', 'images']) if (!out[col]) out[col] = [];
  }
  return out;
}
