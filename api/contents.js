import fs from 'fs';
import path from 'path';
import {
  setCors, getAdminSupabase, isSupabaseContentReady, requireAdmin, sanitizeContent,
} from './_admin.js';

// Vercel Serverless Function: /api/contents ve /api/contents/:slugOrId
//
// Okuma: Supabase panel için hazırlandıysa (supabase/panel_kurulum.sql) oradan,
//        değilse yedekler/contents.json dosyasından.
// Yazma (POST/PUT/DELETE): yalnızca yönetici oturumuyla ve Supabase hazırsa.

function readJsonContents() {
  const jsonPath = path.join(process.cwd(), 'yedekler', 'contents.json');
  if (!fs.existsSync(jsonPath)) return [];
  return JSON.parse(fs.readFileSync(jsonPath, 'utf-8'));
}

function normalize(item) {
  if (!item) return item;
  const out = { ...item };
  for (const col of ['tags', 'features', 'images']) {
    if (typeof out[col] === 'string') {
      try { out[col] = JSON.parse(out[col]); } catch { out[col] = []; }
    }
    if (!Array.isArray(out[col])) out[col] = [];
  }
  out.status = Boolean(out.status);
  return out;
}

async function loadAll(supabase, ready) {
  if (ready) {
    const { data, error } = await supabase.from('contents').select('*');
    if (!error && Array.isArray(data)) return data.map(normalize);
    console.error('Supabase contents okunamadı, JSON yedeğine dönülüyor:', error?.message);
  }
  return readJsonContents();
}

export default async function handler(req, res) {
  setCors(res);
  if (req.method === 'OPTIONS') return res.status(200).end();

  const supabase = getAdminSupabase();
  const ready = await isSupabaseContentReady(supabase);
  const { slug, id, status, category, search } = req.query;
  const key = slug || id;

  try {
    if (req.method === 'GET') {
      const contents = await loadAll(supabase, ready);

      if (key) {
        const target = String(key).toLowerCase();
        const item = contents.find((c) =>
          (c.slug && c.slug.toLowerCase() === target) || String(c.id) === target);
        if (!item) return res.status(404).json({ error: 'İçerik bulunamadı' });
        return res.status(200).json(item);
      }

      let result = [...contents];
      if (status !== undefined && status !== 'all') {
        const wanted = status === 'true' || status === '1';
        result = result.filter((c) => Boolean(c.status) === wanted);
      }
      if (category && category !== 'All') {
        result = result.filter((c) => c.category && c.category.toLowerCase() === String(category).toLowerCase());
      }
      if (search && String(search).trim() !== '') {
        const s = String(search).toLowerCase().trim();
        result = result.filter((c) =>
          (c.title && c.title.toLowerCase().includes(s)) ||
          (c.summary && c.summary.toLowerCase().includes(s)));
      }
      result.sort((a, b) => {
        const oa = a.sort_order ?? 999999;
        const ob = b.sort_order ?? 999999;
        if (oa !== ob) return oa - ob;
        return new Date(b.created_at) - new Date(a.created_at);
      });
      return res.status(200).json(result);
    }

    // ---- Yazma işlemleri ----
    if (!['POST', 'PUT', 'DELETE'].includes(req.method)) {
      return res.status(405).json({ error: 'Method Not Allowed' });
    }
    if (!requireAdmin(req, res)) return;
    if (!ready) {
      return res.status(503).json({
        error: 'Canlı panelden kayıt için Supabase kurulumu tamamlanmalı (supabase/panel_kurulum.sql).',
      });
    }

    if (req.method === 'POST') {
      const body = Array.isArray(req.body) ? req.body[0] : (req.body || {});
      const row = sanitizeContent(body);
      if (!row.title) return res.status(400).json({ error: 'Başlık gereklidir.' });
      const { data, error } = await supabase.from('contents').insert([row]).select().single();
      if (error) return res.status(500).json({ error: error.message });
      return res.status(201).json(normalize(data));
    }

    const numericId = Number(key);
    if (!key || Number.isNaN(numericId)) {
      return res.status(400).json({ error: 'Geçerli bir kayıt kimliği gereklidir.' });
    }

    if (req.method === 'PUT') {
      const row = sanitizeContent(req.body || {}, { partial: true });
      const { data, error } = await supabase.from('contents').update(row).eq('id', numericId).select().maybeSingle();
      if (error) return res.status(500).json({ error: error.message });
      if (!data) return res.status(404).json({ error: 'Kayıt bulunamadı.' });
      return res.status(200).json(normalize(data));
    }

    // DELETE
    const { error } = await supabase.from('contents').delete().eq('id', numericId);
    if (error) return res.status(500).json({ error: error.message });
    return res.status(200).json({ success: true });
  } catch (err) {
    console.error('Vercel contents API error:', err);
    return res.status(500).json({ error: 'İşlem sırasında sunucu hatası.' });
  }
}
