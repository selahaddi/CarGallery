/**
 * Galeri Yerel Supabase İstemci Emülatörü
 * Dış Supabase bulut bağımlılığını tamamen ortadan kaldırır.
 * Mevcut frontend kodunu bozmadan yerel SQLite API'sine yönlendirir.
 */

import fallbackContents from '../yedekler/contents.json';

const API_BASE = '/api';

class LocalQueryBuilder {
  constructor(table) {
    this.table = table;
    this.filters = [];
    this.orderBy = null;
    this.limitVal = null;
    this.action = 'select';
    this.payload = null;
  }

  select() {
    this.action = 'select';
    return this;
  }

  eq(column, value) {
    this.filters.push({ column, value });
    return this;
  }

  order(column, options = {}) {
    this.orderBy = { column, ascending: options.ascending !== false };
    return this;
  }

  limit(count) {
    this.limitVal = count;
    return this;
  }

  insert(data) {
    this.action = 'insert';
    this.payload = data;
    return this;
  }

  update(data) {
    this.action = 'update';
    this.payload = data;
    return this;
  }

  delete() {
    this.action = 'delete';
    return this;
  }

  single() {
    this.isSingle = true;
    return this;
  }

  // Promise arayüzü (await desteği için)
  async then(resolve, reject) {
    try {
      const result = await this.execute();
      resolve(result);
    } catch (err) {
      if (reject) {
        reject(err);
      } else {
        resolve({ data: null, error: { message: err.message || 'Bilinmeyen hata' } });
      }
    }
  }

  async execute() {
    const token = localStorage.getItem('galeri_token');
    const headers = { 'Content-Type': 'application/json' };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    // 1. SELECT İŞLEMİ
    if (this.action === 'select') {
      if (this.table === 'contents') {
        // Tekil kayıt sorgusu (slug veya id ile)
        const slugOrIdFilter = this.filters.find(f => f.column === 'slug' || f.column === 'id');
        if (slugOrIdFilter) {
          try {
            const resp = await fetch(`${API_BASE}/contents/${encodeURIComponent(slugOrIdFilter.value)}`, { headers });
            if (resp.ok) {
              const cType = resp.headers.get('content-type');
              if (cType && cType.includes('application/json')) {
                const item = await resp.json();
                return { data: this.isSingle ? item : [item], error: null };
              }
            }
          } catch (e) {
            console.warn('API fetch failed, using fallback:', e);
          }

          // Fallback: Yerel JSON verisinden tekil kayıt bul
          const target = String(slugOrIdFilter.value).toLowerCase();
          const found = fallbackContents.find(c => 
            (c.slug && c.slug.toLowerCase() === target) || 
            String(c.id) === target
          );
          if (found) {
            return { data: this.isSingle ? found : [found], error: null };
          }
          return { data: null, error: { code: 404, message: 'İçerik bulunamadı' } };
        }

        // Liste sorgusu
        const params = new URLSearchParams();
        const statusFilter = this.filters.find(f => f.column === 'status');
        if (statusFilter !== undefined) {
          params.append('status', String(statusFilter.value));
        } else {
          params.append('status', 'all');
        }

        try {
          const resp = await fetch(`${API_BASE}/contents?${params.toString()}`, { headers });
          if (resp.ok) {
            const cType = resp.headers.get('content-type');
            if (cType && cType.includes('application/json')) {
              const data = await resp.json();
              if (Array.isArray(data)) {
                if (this.isSingle) {
                  return { data: data.length > 0 ? data[0] : null, error: null };
                }
                return { data, error: null };
              }
            }
          }
        } catch (e) {
          console.warn('API list fetch failed, using fallback:', e);
        }

        // Fallback: Yerel JSON verisinden listele
        let list = [...fallbackContents];
        if (statusFilter !== undefined && statusFilter.value !== 'all') {
          const isStatusTrue = statusFilter.value === true || statusFilter.value === 'true' || statusFilter.value === 1 || statusFilter.value === '1';
          list = list.filter(c => Boolean(c.status) === isStatusTrue);
        }
        list.sort((a, b) => (a.sort_order ?? 999) - (b.sort_order ?? 999));
        if (this.isSingle) {
          return { data: list.length > 0 ? list[0] : null, error: null };
        }
        return { data: list, error: null };
      }

      if (this.table === 'offers') {
        const limitParam = this.limitVal ? `?limit=${this.limitVal}` : '';
        const resp = await fetch(`${API_BASE}/offers${limitParam}`, { headers });
        if (!resp.ok) {
          return { data: [], error: { code: resp.status, message: 'Teklifler alınamadı' } };
        }
        const data = await resp.json();
        return { data: Array.isArray(data) ? data : [], error: null };
      }

      return { data: [], error: null };
    }

    // 2. INSERT İŞLEMİ
    if (this.action === 'insert') {
      if (this.table === 'contents') {
        const item = Array.isArray(this.payload) ? this.payload[0] : this.payload;
        const resp = await fetch(`${API_BASE}/contents`, {
          method: 'POST',
          headers,
          body: JSON.stringify(item)
        });
        const data = await resp.json();
        return { data: [data], error: resp.ok ? null : toError(data, resp.status) };
      }

      if (this.table === 'offers') {
        const resp = await fetch(`${API_BASE}/offers`, {
          method: 'POST',
          headers,
          body: JSON.stringify(this.payload)
        });
        const data = await resp.json();
        return { data: [data], error: resp.ok ? null : toError(data, resp.status) };
      }
    }

    // 3. UPDATE İŞLEMİ
    if (this.action === 'update') {
      if (this.table === 'contents') {
        const idFilter = this.filters.find(f => f.column === 'id');
        if (idFilter) {
          const resp = await fetch(`${API_BASE}/contents/${idFilter.value}`, {
            method: 'PUT',
            headers,
            body: JSON.stringify(this.payload)
          });
          const data = await resp.json();
          return { data: [data], error: resp.ok ? null : toError(data, resp.status) };
        }
      }
    }

    // 4. DELETE İŞLEMİ
    if (this.action === 'delete') {
      if (this.table === 'contents') {
        const idFilter = this.filters.find(f => f.column === 'id');
        if (idFilter) {
          const resp = await fetch(`${API_BASE}/contents/${idFilter.value}`, {
            method: 'DELETE',
            headers
          });
          if (resp.ok) return { error: null };
          const errBody = await resp.json().catch(() => ({}));
          return { error: toError(errBody, resp.status, 'Silme işlemi başarısız') };
        }
      }
    }

    return { data: null, error: null };
  }
}

// Auth Dinleyicileri
// Sunucunun {error: '...'} yanıtını panelin beklediği {message} biçimine çevirir
function toError(body, status, fallback = 'İşlem başarısız') {
  const message = (body && (body.message || body.error)) || fallback;
  return { ...(body || {}), message, status };
}

// Yüklenen dosyanın sunucudaki gerçek adresi (Vercel'de Supabase Storage URL'si)
const uploadedUrls = new Map();

// Vercel istek gövdesi ~4,5 MB ile sınırlı: büyük fotoğrafları tarayıcıda küçült.
const UPLOAD_SOFT_LIMIT = 3.5 * 1024 * 1024;
async function shrinkImageForUpload(file) {
  if (!file || file.size <= UPLOAD_SOFT_LIMIT || !/^image\/(jpeg|png|webp)$/.test(file.type)) return file;
  if (typeof createImageBitmap !== 'function' || typeof document === 'undefined') return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 2560 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close?.();
    for (const quality of [0.86, 0.78, 0.7]) {
      const blob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', quality));
      if (blob && blob.size <= UPLOAD_SOFT_LIMIT) {
        return new File([blob], (file.name || 'foto').replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' });
      }
    }
  } catch (e) {
    console.warn('Fotoğraf küçültülemedi, olduğu gibi yükleniyor:', e);
  }
  return file;
}

const authListeners = new Set();
function notifyAuthChange(event, session) {
  authListeners.forEach(cb => {
    try {
      cb(event, session);
    } catch (e) {
      console.error('Auth listener error:', e);
    }
  });
}

// Realtime Kanalları
const activeChannels = new Map();

export const supabase = {
  from(tableName) {
    return new LocalQueryBuilder(tableName);
  },

  auth: {
    async signInWithPassword({ email, password }) {
      try {
        const resp = await fetch(`${API_BASE}/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password })
        });

        const data = await resp.json();
        if (!resp.ok) {
          return { data: { user: null, session: null }, error: { message: data.error || 'Giriş başarısız' } };
        }

        localStorage.setItem('galeri_token', data.session.access_token);
        localStorage.setItem('galeri_user', JSON.stringify(data.user));
        notifyAuthChange('SIGNED_IN', data.session);

        return { data, error: null };
      } catch (err) {
        return { data: { user: null, session: null }, error: { message: err.message } };
      }
    },

    async getSession() {
      const token = localStorage.getItem('galeri_token');
      const userStr = localStorage.getItem('galeri_user');
      if (!token) {
        return { data: { session: null }, error: null };
      }

      // Token'ı sunucuda doğrula (süresi dolmuş/geçersiz oturumla panel açılmasın)
      try {
        const resp = await fetch(`${API_BASE}/auth/session`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (resp.ok) {
          const data = await resp.json();
          if (!data.session) {
            localStorage.removeItem('galeri_token');
            localStorage.removeItem('galeri_user');
            return { data: { session: null }, error: null };
          }
          return { data: { session: data.session }, error: null };
        }
      } catch {
        // Ağ hatası: yerel bilgilerle devam et, yazma işlemleri sunucuda yine doğrulanır
      }

      try {
        const user = userStr ? JSON.parse(userStr) : { email: 'admin' };
        const session = { access_token: token, user };
        return { data: { session }, error: null };
      } catch {
        return { data: { session: null }, error: null };
      }
    },

    async signOut() {
      localStorage.removeItem('galeri_token');
      localStorage.removeItem('galeri_user');
      notifyAuthChange('SIGNED_OUT', null);
      return { error: null };
    },

    onAuthStateChange(callback) {
      authListeners.add(callback);
      // İlk durumu anında bildir
      const token = localStorage.getItem('galeri_token');
      const userStr = localStorage.getItem('galeri_user');
      if (token && userStr) {
        try {
          const user = JSON.parse(userStr);
          callback('SIGNED_IN', { access_token: token, user });
        } catch {
          callback('SIGNED_OUT', null);
        }
      } else {
        callback('SIGNED_OUT', null);
      }

      return {
        data: {
          subscription: {
            unsubscribe: () => {
              authListeners.delete(callback);
            }
          }
        }
      };
    }
  },

  storage: {
    from() {
      return {
        async upload(fileName, file) {
          try {
            const prepared = await shrinkImageForUpload(file);
            const formData = new FormData();
            formData.append('file', prepared, fileName);

            const token = localStorage.getItem('galeri_token');
            const headers = {};
            if (token) headers['Authorization'] = `Bearer ${token}`;

            const resp = await fetch(`${API_BASE}/upload`, {
              method: 'POST',
              headers,
              body: formData
            });

            if (!resp.ok) {
              const errData = await resp.json().catch(() => ({}));
              return { data: null, error: { message: errData.error || 'Resim yüklenemedi' } };
            }

            const data = await resp.json();
            if (data.publicUrl) uploadedUrls.set(fileName, data.publicUrl);
            return { data: { path: data.fileName, publicUrl: data.publicUrl }, error: null };
          } catch (err) {
            return { data: null, error: { message: err.message } };
          }
        },

        getPublicUrl(fileName) {
          if (!fileName) return { data: { publicUrl: '' } };
          if (uploadedUrls.has(fileName)) return { data: { publicUrl: uploadedUrls.get(fileName) } };
          if (fileName.startsWith('http://') || fileName.startsWith('https://') || fileName.startsWith('/uploads/')) {
            return { data: { publicUrl: fileName } };
          }
          return { data: { publicUrl: `/uploads/${fileName}` } };
        }
      };
    }
  },

  channel(channelName) {
    let eventSource = null;
    const callbacks = [];

    const chObj = {
      name: channelName,
      on(_type, _filter, callback) {
        callbacks.push(callback);
        return chObj;
      },
      subscribe() {
        if (typeof window !== 'undefined' && window.EventSource) {
          try {
            const token = localStorage.getItem('galeri_token');
            if (!token) return chObj; // Canlı teklif akışı yalnızca yöneticiler içindir
            eventSource = new EventSource(`${API_BASE}/realtime/stream?token=${encodeURIComponent(token)}`);
            eventSource.onmessage = (event) => {
              try {
                const payload = JSON.parse(event.data);
                callbacks.forEach(cb => cb(payload));
              } catch (e) {
                console.error('SSE JSON parse error:', e);
              }
            };
            activeChannels.set(chObj, eventSource);
          } catch (e) {
            console.warn('Realtime SSE bağlantısı açılamadı:', e);
          }
        }
        return chObj;
      }
    };

    return chObj;
  },

  removeChannel(channel) {
    if (channel && activeChannels.has(channel)) {
      const es = activeChannels.get(channel);
      if (es) es.close();
      activeChannels.delete(channel);
    }
  }
};

export default supabase;
