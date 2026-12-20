/**
 * ŞİRKET BİLGİLERİ — Impressum ve Datenschutz sayfaları bu dosyadan beslenir.
 *
 * null bırakılan her alan sitede kırmızı "BITTE AUSFÜLLEN" etiketiyle görünür.
 * Yayına almadan önce tüm alanları doldurun ve metinleri bir avukata/veri koruma
 * danışmanına kontrol ettirin. (Bu dosyadaki metinler hukuki danışmanlık değildir.)
 */
export const COMPANY = {
  // § 5 DDG — Zorunlu bilgiler
  name: 'AutoRaten GmbH', // Tam ticari unvan (sicildeki haliyle)
  street: null, // Örn. 'Musterstraße 12'
  postalCode: null, // Örn. '10115'
  city: null, // Örn. 'Berlin'
  country: 'Deutschland',
  managingDirectors: null, // Geschäftsführer, örn. 'Max Mustermann'
  phone: null, // Örn. '+49 30 1234567'
  email: null, // Örn. 'info@autoraten.de'

  registerCourt: null, // Registergericht, örn. 'Amtsgericht Charlottenburg'
  registerNumber: null, // Örn. 'HRB 123456 B'
  vatId: null, // USt-IdNr. (§ 27a UStG), örn. 'DE123456789'

  // § 18 Abs. 2 MStV — İçerikten sorumlu kişi ve adresi
  contentResponsible: null, // Örn. 'Max Mustermann, Anschrift wie oben'

  // Kredi aracılığı yapılıyorsa (§ 34c / § 34i GewO) izin ve denetim makamı zorunludur.
  // Yalnızca bayi olarak banka kredisine yönlendiriyorsanız avukatınıza danışın.
  // Gerekmiyorsa null bırakın; o zaman bölüm hiç gösterilmez (eksik olarak işaretlenmez).
  creditPermit: null, // Örn. 'Erlaubnis nach § 34c Abs. 1 Satz 1 Nr. 2 GewO'
  supervisoryAuthority: null, // Örn. 'IHK Berlin, Fasanenstraße 85, 10623 Berlin'

  // Tüketici uyuşmazlık çözümü (§ 36 VSBG). false = katılmaya hazır/yükümlü değiliz.
  participatesInConsumerArbitration: false,

  // Veri koruma
  dataProtectionOfficer: null, // Gerekmiyorsa null bırakın (bölüm gizlenir)
  offerRetentionMonths: 12, // Sözleşme olmazsa teklif verilerinin silinme süresi (ay)
  privacyLastUpdated: '2026-12-20',
};

// Zorunlu alanlar: doldurulmamışsa sayfada uyarı gösterilir
export const REQUIRED_FIELDS = [
  'name', 'street', 'postalCode', 'city', 'managingDirectors', 'phone', 'email',
  'registerCourt', 'registerNumber', 'vatId', 'contentResponsible',
];

export function missingCompanyFields() {
  return REQUIRED_FIELDS.filter((k) => !COMPANY[k]);
}
