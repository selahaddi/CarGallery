/**
 * Basit bellek içi hız sınırlayıcı (kayan pencere).
 * Express sunucusunda süreç boyunca, Vercel'de ise sıcak fonksiyon örneği boyunca geçerlidir;
 * dağıtık bir sınır gerekiyorsa Vercel Firewall / Upstash gibi kalıcı bir depo kullanılmalıdır.
 * Dosya adı "_" ile başladığı için Vercel bunu ayrı bir API ucu olarak yayınlamaz.
 */
const buckets = new Map();

export function getClientIp(req) {
  const fwd = req.headers?.['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) return fwd.split(',')[0].trim();
  return req.ip || req.socket?.remoteAddress || 'unknown';
}

/**
 * @returns {{ allowed: boolean, retryAfterSec: number }}
 */
export function checkRateLimit(key, { limit = 5, windowMs = 10 * 60 * 1000 } = {}) {
  const now = Date.now();
  const hits = (buckets.get(key) || []).filter((ts) => now - ts < windowMs);

  if (hits.length >= limit) {
    buckets.set(key, hits);
    const retryAfterSec = Math.ceil((windowMs - (now - hits[0])) / 1000);
    return { allowed: false, retryAfterSec };
  }

  hits.push(now);
  buckets.set(key, hits);

  // Bellek büyümesini önlemek için ara sıra eski kayıtları temizle
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) {
      if (!v.some((ts) => now - ts < windowMs)) buckets.delete(k);
    }
  }
  return { allowed: true, retryAfterSec: 0 };
}

// Formdaki gizli "website" alanı insanlar tarafından görülmez; doluysa istek bir bottur.
export function isHoneypotTripped(body) {
  const v = body?.website ?? body?.customer?.website;
  return typeof v === 'string' && v.trim().length > 0;
}
