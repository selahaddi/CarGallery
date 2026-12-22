import bcrypt from 'bcryptjs';
import { setCors, signAdminToken, verifyAdminToken } from './_admin.js';
import { checkRateLimit, getClientIp } from './_rateLimit.js';

// Vercel Serverless Function: /api/auth/login ve /api/auth/session (vercel.json yönlendirmesi ile)
export default async function handler(req, res) {
  setCors(res, 'GET, POST, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const action = String(req.query.action || '');

  if (action === 'session' && req.method === 'GET') {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    const decoded = verifyAdminToken(token);
    if (!decoded) return res.status(200).json({ session: null });
    return res.status(200).json({
      session: { access_token: token, user: { id: decoded.id, email: decoded.email } },
    });
  }

  if (action === 'login' && req.method === 'POST') {
    const limit = checkRateLimit(`login:${getClientIp(req)}`, { limit: 8, windowMs: 15 * 60 * 1000 });
    if (!limit.allowed) {
      res.setHeader('Retry-After', String(limit.retryAfterSec));
      return res.status(429).json({ error: 'Çok fazla deneme. Lütfen biraz sonra tekrar deneyin.' });
    }

    const adminEmail = (process.env.ADMIN_EMAIL || '').toLowerCase().trim();
    const adminHash = process.env.ADMIN_PASSWORD_HASH || '';
    if (!adminEmail || !adminHash || !process.env.JWT_SECRET) {
      return res.status(503).json({ error: 'Panel girişi henüz yapılandırılmadı (ADMIN_EMAIL / ADMIN_PASSWORD_HASH / JWT_SECRET).' });
    }

    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'E-posta ve şifre gereklidir.' });
    }
    const emailOk = String(email).toLowerCase().trim() === adminEmail;
    // E-posta yanlış olsa da karşılaştırmayı yap: yanıt süresi hesabın varlığını ele vermesin
    const passOk = await bcrypt.compare(String(password), adminHash);
    if (!emailOk || !passOk) {
      return res.status(400).json({ error: 'Geçersiz kullanıcı adı veya şifre.' });
    }

    const token = signAdminToken(adminEmail);
    const user = { id: 'vercel-admin', email: adminEmail };
    return res.status(200).json({ session: { access_token: token, user }, user });
  }

  return res.status(405).json({ error: 'Method Not Allowed' });
}
