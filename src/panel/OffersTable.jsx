import { useState } from 'react';
import { Phone, Mail, Search, ReceiptText } from 'lucide-react';

export default function OffersTable({ offers, compact = false }) {
  const [query, setQuery] = useState('');

  const filtered = compact
    ? offers.slice(0, 5)
    : offers.filter((o) => {
        if (!query.trim()) return true;
        const q = query.toLowerCase();
        return (
          (o.customer_name || '').toLowerCase().includes(q) ||
          (o.customer_email || '').toLowerCase().includes(q) ||
          (o.customer_phone || '').toLowerCase().includes(q) ||
          (o.car_title || '').toLowerCase().includes(q)
        );
      });

  return (
    <div className="bg-white border border-border-subtle rounded-2xl overflow-hidden">
      {!compact && (
        <div className="p-4 sm:p-5 border-b border-border-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-primary">Tüm Müşteri Teklifleri ({filtered.length})</h2>
            <p className="text-xs text-secondary mt-0.5">
              Müşterilerin finansman hesaplayıcısından gönderdiği talepler anlık olarak buraya düşer.
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-secondary/60 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Müşteri, telefon veya araç ara..."
              className="w-full pl-10 pr-3.5 py-2 rounded-xl border border-border-subtle bg-[#fafaf8] text-xs text-primary focus:outline-none focus:bg-white focus:border-accent-indigo transition-all"
            />
          </div>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="py-14 px-6 text-center">
          <div className="w-12 h-12 rounded-2xl bg-surface-container-low flex items-center justify-center mx-auto mb-3 text-secondary">
            <ReceiptText className="w-5 h-5" />
          </div>
          <p className="text-sm font-medium text-primary">Gösterilecek teklif bulunamadı</p>
          <p className="text-xs text-secondary mt-1">
            Müşteriler siteden teklif talep ettiğinde anında burada listelenir.
          </p>
        </div>
      ) : (
        <div
          tabIndex={0}
          role="region"
          aria-label="Müşteri teklifleri tablosu"
          className="panel-table-wrapper"
        >
          <table className="panel-table">
            <thead>
              <tr className="border-b border-border-subtle">
                <th className="py-3 px-4 text-left text-[11px] font-semibold text-secondary uppercase tracking-wider">
                  Müşteri
                </th>
                <th className="py-3 px-4 text-left text-[11px] font-semibold text-secondary uppercase tracking-wider">
                  İlgilenilen Araç
                </th>
                <th className="py-3 px-4 text-left text-[11px] font-semibold text-secondary uppercase tracking-wider">
                  Tarih
                </th>
                <th className="py-3 px-4 text-right text-[11px] font-semibold text-secondary uppercase tracking-wider">
                  Peşinat
                </th>
                <th className="py-3 px-4 text-right text-[11px] font-semibold text-secondary uppercase tracking-wider">
                  Aylık / Vade
                </th>
                <th className="py-3 px-4 text-right text-[11px] font-semibold text-secondary uppercase tracking-wider">
                  İletişim
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle/60">
              {filtered.map((offer) => (
                <tr key={offer.id} className="hover:bg-[#fafaf8] transition-colors">
                  <th scope="row" className="py-3.5 px-4 text-sm text-primary whitespace-nowrap">
                    <div>{offer.customer_name || 'İsimsiz Müşteri'}</div>
                    <div className="text-xs font-normal text-secondary mt-0.5">
                      {offer.customer_phone || offer.customer_email || '—'}
                    </div>
                  </th>
                  <td data-label="Araç" className="py-3.5 px-4 text-sm text-primary font-medium">
                    {offer.car_title || '—'}
                  </td>
                  <td data-label="Tarih" className="py-3.5 px-4 text-xs text-secondary whitespace-nowrap">
                    {offer.created_at
                      ? `${new Date(offer.created_at).toLocaleDateString('tr-TR')} ${new Date(
                          offer.created_at
                        ).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}`
                      : '—'}
                  </td>
                  <td data-label="Peşinat" className="py-3.5 px-4 text-sm text-primary font-medium text-right whitespace-nowrap">
                    €{Number(offer.down_payment || 0).toLocaleString('de-DE')}
                  </td>
                  <td data-label="Aylık / Vade" className="py-3.5 px-4 text-right whitespace-nowrap">
                    <span className="text-sm font-semibold text-accent-indigo">
                      €{Number(offer.monthly_rate || 0).toLocaleString('de-DE')}
                    </span>
                    {offer.term_months && (
                      <span className="text-xs text-secondary ml-1">/ {offer.term_months} ay</span>
                    )}
                  </td>
                  <td data-label="İletişim" className="py-3.5 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      {offer.customer_phone && (
                        <a
                          href={`tel:${offer.customer_phone}`}
                          title={`Ara: ${offer.customer_phone}`}
                          className="p-2 rounded-lg border border-border-subtle text-secondary hover:text-accent-emerald hover:border-accent-emerald/30 hover:bg-accent-emerald/10 transition-colors"
                        >
                          <Phone className="w-3.5 h-3.5" />
                        </a>
                      )}
                      {offer.customer_email && (
                        <a
                          href={`mailto:${offer.customer_email}`}
                          title={`E-posta: ${offer.customer_email}`}
                          className="p-2 rounded-lg border border-border-subtle text-secondary hover:text-accent-indigo hover:border-accent-indigo/30 hover:bg-accent-indigo/10 transition-colors"
                        >
                          <Mail className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
