// Vercel sunucusuz fonksiyonları kalıcı SSE bağlantısı tutamaz.
// 204 yanıtı tarayıcıdaki EventSource'u yeniden denemeden kapatır; panel teklifleri
// açılışta ve "Yenile" ile yükler.
export default function handler(_req, res) {
  res.status(204).end();
}
