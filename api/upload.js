import crypto from 'crypto';
import { setCors, getAdminSupabase, requireAdmin } from './_admin.js';

// Vercel Serverless Function: /api/upload
// Panelden gelen fotoğrafı Supabase Storage'daki herkese açık "car-images" kovasına yükler.
// Vercel istek gövdesi en fazla ~4,5 MB olabilir; panel büyük fotoğrafları yüklemeden önce küçültür.

export const config = { api: { bodyParser: false } };

const BUCKET = 'car-images';
const ALLOWED = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/avif': 'avif', 'image/gif': 'gif' };
const MAX_BYTES = 4.4 * 1024 * 1024;

async function readRaw(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BYTES) throw Object.assign(new Error('Dosya çok büyük (en fazla 4 MB).'), { status: 413 });
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

let bucketChecked = false;
async function ensureBucket(supabase) {
  if (bucketChecked) return;
  const { data } = await supabase.storage.getBucket(BUCKET);
  if (!data) {
    const { error } = await supabase.storage.createBucket(BUCKET, {
      public: true,
      fileSizeLimit: '15MB',
      allowedMimeTypes: Object.keys(ALLOWED),
    });
    if (error && !/already exists/i.test(error.message)) throw error;
  }
  bucketChecked = true;
}

export default async function handler(req, res) {
  setCors(res, 'POST, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });
  if (!requireAdmin(req, res)) return;

  const supabase = getAdminSupabase();
  if (!supabase) return res.status(503).json({ error: 'Supabase yapılandırılmamış.' });

  try {
    const raw = await readRaw(req);
    const form = await new Response(raw, {
      headers: { 'content-type': req.headers['content-type'] || '' },
    }).formData();
    const file = form.get('file');
    if (!file || typeof file === 'string') return res.status(400).json({ error: 'Dosya yüklenmedi.' });

    const ext = ALLOWED[file.type];
    if (!ext) return res.status(400).json({ error: 'Yalnızca görsel dosyaları yüklenebilir (JPG, PNG, WebP, AVIF, GIF).' });

    await ensureBucket(supabase);
    const objectPath = `cars/${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
    const { error } = await supabase.storage
      .from(BUCKET)
      .upload(objectPath, Buffer.from(await file.arrayBuffer()), { contentType: file.type, upsert: false });
    if (error) return res.status(500).json({ error: error.message });

    const { data } = supabase.storage.from(BUCKET).getPublicUrl(objectPath);
    return res.status(200).json({ publicUrl: data.publicUrl, fileName: objectPath });
  } catch (err) {
    console.error('Upload error:', err);
    return res.status(err.status || 500).json({ error: err.status ? err.message : 'Resim yüklenemedi.' });
  }
}
