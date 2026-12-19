import { useEffect, useRef, useState } from 'react';
import {
  X,
  Save,
  Loader2,
  Upload,
  Star,
  Trash2,
  Plus,
  Calculator,
  Car,
  CreditCard,
  Images,
  Link as LinkIcon,
} from 'lucide-react';

export default function VehicleFormDrawer({
  isOpen,
  onClose,
  form,
  setForm,
  editingId,
  onSubmit,
  actionLoading,
  onCoverUpload,
  uploadingImage,
  onGalleryUpload,
  uploadingGallery,
  existingCategories,
  t,
}) {
  const dialogRef = useRef(null);
  const [activeTab, setActiveTab] = useState('general');
  const [newPhotoUrl, setNewPhotoUrl] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen) {
      setActiveTab('general');
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  const galleryList = form.images
    ? form.images
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  const handleRemoveGalleryPhoto = (idx) => {
    const updated = galleryList.filter((_, i) => i !== idx);
    setForm((prev) => ({ ...prev, images: updated.join('\n') }));
  };

  const handleSetAsCover = (url) => {
    setForm((prev) => ({ ...prev, image_url: url }));
  };

  const handleAddPhotoUrl = () => {
    const trimmed = newPhotoUrl.trim();
    if (!trimmed) return;
    const updated = galleryList.includes(trimmed) ? galleryList : [...galleryList, trimmed];
    setForm((prev) => ({
      ...prev,
      image_url: prev.image_url || trimmed,
      images: updated.join('\n'),
    }));
    setNewPhotoUrl('');
  };

  const handleAutoCalculateRate = () => {
    const price = parseFloat(form.price) || 0;
    const rawDown = parseFloat(form.down_payment) || 0;
    const minDown = price > 0 ? Math.round((price * 0.1) / 500) * 500 : 0;
    const maxDown = price > 0 ? Math.round((price * 0.8) / 500) * 500 : 0;
    const down = Math.min(maxDown, Math.max(minDown, rawDown));
    const minTerm = Math.max(1, parseInt(form.min_term_months, 10) || 12);
    const maxTerm = Math.min(120, Math.max(minTerm, parseInt(form.max_term_months, 10) || 72));
    const months = Math.min(maxTerm, Math.max(minTerm, parseInt(form.term_months, 10) || minTerm));
    const annualRate = Math.min(25, Math.max(0, parseFloat(form.interest_rate) || 0));
    const principal = Math.max(0, price - down);
    if (principal <= 0 || months <= 0) return;

    let monthly;
    if (annualRate <= 0) {
      monthly = principal / months;
    } else {
      const r = annualRate / 100 / 12;
      monthly = (principal * r) / (1 - Math.pow(1 + r, -months));
    }
    setForm((prev) => ({
      ...prev,
      down_payment: down.toString(),
      min_term_months: minTerm.toString(),
      max_term_months: maxTerm.toString(),
      term_months: months.toString(),
      monthly_rate: Math.round(monthly).toString(),
    }));
  };

  // Real-time financing validation rules
  const financingErrors = (() => {
    const errs = {};
    const price = form.price !== '' ? parseFloat(form.price) : null;
    const down = form.down_payment !== '' ? parseFloat(form.down_payment) : null;
    const minTerm = form.min_term_months !== '' ? parseInt(form.min_term_months, 10) : 12;
    const maxTerm = form.max_term_months !== '' ? parseInt(form.max_term_months, 10) : 72;
    const term = form.term_months !== '' ? parseInt(form.term_months, 10) : null;
    const rate = form.interest_rate !== '' ? parseFloat(form.interest_rate) : null;
    const monthly = form.monthly_rate !== '' ? parseFloat(form.monthly_rate) : null;

    if (price !== null && (isNaN(price) || price < 1000 || price > 5000000)) {
      errs.price = 'Fiyat €1.000 ile €5.000.000 arasında olmalıdır.';
    }
    if (down !== null && price !== null && price > 0) {
      const minDown = Math.round(price * 0.1);
      const maxDown = Math.round(price * 0.8);
      if (down < minDown) {
        errs.down_payment = `Peşinat en az %10 (€${minDown.toLocaleString('de-DE')}) olmalıdır.`;
      } else if (down > maxDown) {
        errs.down_payment = `Peşinat en fazla %80 (€${maxDown.toLocaleString('de-DE')}) olabilir.`;
      }
    } else if (down !== null && down < 0) {
      errs.down_payment = 'Peşinat negatif olamaz.';
    }
    if (isNaN(minTerm) || minTerm < 1 || minTerm > 120) {
      errs.min_term_months = 'Minimum taksit 1 – 120 ay arasında olmalıdır.';
    }
    if (isNaN(maxTerm) || maxTerm < 1 || maxTerm > 120) {
      errs.max_term_months = 'Maksimum taksit 1 – 120 ay arasında olmalıdır.';
    }
    if (!errs.min_term_months && !errs.max_term_months && minTerm > maxTerm) {
      errs.min_term_months = 'Minimum taksit maksimumdan büyük olamaz.';
    }
    if (term !== null && (isNaN(term) || term < minTerm || term > maxTerm)) {
      errs.term_months = `Varsayılan vade ${minTerm} – ${maxTerm} ay arasında olmalıdır.`;
    }
    if (rate !== null && (isNaN(rate) || rate < 0 || rate > 25)) {
      errs.interest_rate = 'Faiz oranı %0 ile %25 arasında olmalıdır.';
    }
    if (monthly !== null && price !== null && (monthly < 0 || monthly >= price)) {
      errs.monthly_rate = 'Aylık taksit satış fiyatından küçük ve geçerli olmalıdır.';
    }
    return errs;
  })();

  const hasFinancingErrors = Object.keys(financingErrors).length > 0;

  const handleGuardedSubmit = (e) => {
    if (hasFinancingErrors) {
      e.preventDefault();
      setActiveTab('finance');
      return;
    }
    onSubmit(e);
  };

  const inputClass =
    'w-full px-3.5 py-2.5 rounded-xl text-sm bg-white border border-border-subtle text-primary focus:outline-none focus:border-accent-indigo focus:ring-2 focus:ring-accent-indigo/15 transition-all placeholder:text-secondary/45';
  const labelClass = 'block text-xs font-semibold text-secondary mb-1.5';

  return (
    <dialog
      ref={dialogRef}
      className="panel-dialog panel-drawer"
      aria-labelledby="vehicle-drawer-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) {
          onClose();
        }
      }}
    >
      {/* Header */}
      <div className="px-6 py-5 border-b border-border-subtle bg-white flex items-center justify-between gap-4 shrink-0">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-accent-indigo/10 text-accent-indigo">
              {editingId ? `Düzenleniyor #${editingId}` : 'Yeni Kayıt'}
            </span>
          </div>
          <h1 id="vehicle-drawer-title" className="text-xl font-semibold text-primary mt-1 tracking-tight">
            {editingId ? form.title || t('dash_form_edit') : t('dash_form_add')}
          </h1>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Paneli kapat"
          className="p-2 rounded-xl border border-border-subtle text-secondary hover:text-primary hover:bg-surface-container-low transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Section Tabs */}
      <div className="px-6 py-2.5 border-b border-border-subtle bg-[#fafaf8] flex gap-2 shrink-0 overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveTab('general')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
            activeTab === 'general'
              ? 'bg-primary text-white shadow-sm'
              : 'text-secondary hover:text-primary hover:bg-white'
          }`}
        >
          <Car className="w-4 h-4" />
          <span>1. Araç Bilgileri</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('finance')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
            activeTab === 'finance'
              ? 'bg-primary text-white shadow-sm'
              : 'text-secondary hover:text-primary hover:bg-white'
          }`}
        >
          <CreditCard className="w-4 h-4" />
          <span>2. Fiyat & Finansman</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('media')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
            activeTab === 'media'
              ? 'bg-primary text-white shadow-sm'
              : 'text-secondary hover:text-primary hover:bg-white'
          }`}
        >
          <Images className="w-4 h-4" />
          <span>3. Görseller ({galleryList.length})</span>
        </button>
      </div>

      {/* Form Body */}
      <form id="vehicle-editor-form" onSubmit={handleGuardedSubmit} className="flex-1 overflow-y-auto px-6 py-6 space-y-5 bg-[#fcfcfb]">
        {/* TAB 1: GENERAL */}
        {activeTab === 'general' && (
          <div className="space-y-5">
            {/* Publish Status Toggle Card */}
            <div className="flex items-center justify-between p-4 rounded-2xl bg-white border border-border-subtle">
              <div>
                <p className="text-sm font-semibold text-primary">Yayında (Müşterilere Görünür)</p>
                <p className="text-xs text-secondary mt-0.5">
                  Kapatıldığında araç müşteri vitrininde gizlenir veya satıldı olarak işaretlenir.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={Boolean(form.status)}
                onClick={() => setForm((prev) => ({ ...prev, status: !prev.status }))}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors ${
                  form.status ? 'bg-accent-emerald' : 'bg-secondary/30'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform mt-0.5 ${
                    form.status ? 'translate-x-5' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>

            <div>
              <label htmlFor="vf-title" className={labelClass}>
                {t('dash_label_title')} *
              </label>
              <input
                id="vf-title"
                type="text"
                required
                autoFocus
                className={inputClass}
                placeholder="Örn: Porsche 911 Turbo S"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="vf-category" className={labelClass}>
                  {t('dash_label_category')}
                </label>
                <input
                  id="vf-category"
                  list="panel-category-suggestions"
                  type="text"
                  className={inputClass}
                  placeholder="Örn: Lüks SUV, Spor Sedan"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                />
                <datalist id="panel-category-suggestions">
                  {existingCategories.map((cat) => (
                    <option key={cat} value={cat} />
                  ))}
                </datalist>
              </div>
              <div>
                <label htmlFor="vf-slug" className={labelClass}>
                  {t('dash_label_slug')}
                </label>
                <input
                  id="vf-slug"
                  type="text"
                  className={inputClass}
                  placeholder="Boş bırakılırsa otomatik oluşur"
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="vf-year" className={labelClass}>
                  {t('dash_label_year')}
                </label>
                <input
                  id="vf-year"
                  type="number"
                  min="1900"
                  max={new Date().getFullYear() + 2}
                  className={inputClass}
                  placeholder="2024"
                  value={form.year}
                  onChange={(e) => setForm({ ...form, year: e.target.value })}
                />
              </div>
              <div>
                <label htmlFor="vf-mileage" className={labelClass}>
                  {t('dash_label_mileage')}
                </label>
                <input
                  id="vf-mileage"
                  type="number"
                  min="0"
                  className={inputClass}
                  placeholder="12500"
                  value={form.mileage}
                  onChange={(e) => setForm({ ...form, mileage: e.target.value })}
                />
              </div>
              <div className="col-span-2 sm:col-span-1">
                <label htmlFor="vf-phone" className={labelClass}>
                  {t('dash_label_phone')}
                </label>
                <input
                  id="vf-phone"
                  type="text"
                  className={inputClass}
                  placeholder="015737641145"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="vf-features" className={labelClass}>
                  {t('dash_label_features')} (virgülle ayırın)
                </label>
                <input
                  id="vf-features"
                  type="text"
                  className={inputClass}
                  placeholder="Carbon Paket, Burmester, Panoramik Cam"
                  value={form.features}
                  onChange={(e) => setForm({ ...form, features: e.target.value })}
                />
              </div>
              <div>
                <label htmlFor="vf-tags" className={labelClass}>
                  {t('dash_label_tags')} (virgülle ayırın)
                </label>
                <input
                  id="vf-tags"
                  type="text"
                  className={inputClass}
                  placeholder="Porsche, 911, Coupe"
                  value={form.tags}
                  onChange={(e) => setForm({ ...form, tags: e.target.value })}
                />
              </div>
            </div>

            <div>
              <label htmlFor="vf-summary" className={labelClass}>
                {t('dash_label_summary')}
              </label>
              <textarea
                id="vf-summary"
                rows={2}
                className={`${inputClass} resize-none`}
                placeholder="Vitrin kartında görünen kısa özet..."
                value={form.summary}
                onChange={(e) => setForm({ ...form, summary: e.target.value })}
              />
            </div>

            <div>
              <label htmlFor="vf-body" className={labelClass}>
                {t('dash_label_body')} *
              </label>
              <textarea
                id="vf-body"
                rows={5}
                required
                className={`${inputClass} resize-y`}
                placeholder="Araç hakkında detaylı açıklama, donanım ve durum bilgileri..."
                value={form.body}
                onChange={(e) => setForm({ ...form, body: e.target.value })}
              />
            </div>
          </div>
        )}

        {/* TAB 2: FINANCE */}
        {activeTab === 'finance' && (
          <div className="space-y-5">
            <div className="p-4 rounded-2xl bg-accent-indigo/5 border border-accent-indigo/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-primary">Finansman Özeti</p>
                <p className="text-xs text-secondary mt-0.5">
                  Fiyat, peşinat, vade ve faizi girdikten sonra aylık taksiti otomatik hesaplayabilirsiniz.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAutoCalculateRate}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-accent-indigo text-white text-xs font-semibold hover:bg-accent-indigo/90 transition-colors shrink-0"
              >
                <Calculator className="w-4 h-4" />
                <span>Taksit Hesapla</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="vf-price" className={labelClass}>
                  {t('dash_label_price')} (€)
                </label>
                <input
                  id="vf-price"
                  type="number"
                  step="0.01"
                  min="1000"
                  max="5000000"
                  className={`${inputClass} font-semibold text-base ${financingErrors.price ? 'border-error' : ''}`}
                  placeholder="185000"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                />
                <p className={`text-[11px] mt-1 ${financingErrors.price ? 'text-error font-medium' : 'text-secondary'}`}>
                  {financingErrors.price || 'Sınır: €1.000 – €5.000.000'}
                </p>
              </div>
              <div>
                <label htmlFor="vf-down" className={labelClass}>
                  {t('dash_label_down')} (€)
                </label>
                <input
                  id="vf-down"
                  type="number"
                  step="100"
                  min="0"
                  className={`${inputClass} ${financingErrors.down_payment ? 'border-error' : ''}`}
                  placeholder="35000"
                  value={form.down_payment}
                  onChange={(e) => setForm({ ...form, down_payment: e.target.value })}
                />
                <p className={`text-[11px] mt-1 ${financingErrors.down_payment ? 'text-error font-medium' : 'text-secondary'}`}>
                  {financingErrors.down_payment || 'Sınır: Satış fiyatının %10 – %80 arası'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="vf-min-term" className={labelClass}>
                  Minimum Taksit Sayısı (Ay)
                </label>
                <input
                  id="vf-min-term"
                  type="number"
                  min="1"
                  max="120"
                  className={`${inputClass} ${financingErrors.min_term_months ? 'border-error' : ''}`}
                  placeholder="12"
                  value={form.min_term_months}
                  onChange={(e) => setForm({ ...form, min_term_months: e.target.value })}
                />
                <p className={`text-[11px] mt-1 ${financingErrors.min_term_months ? 'text-error font-medium' : 'text-secondary'}`}>
                  {financingErrors.min_term_months || 'Müşterinin seçebileceği en düşük vade'}
                </p>
              </div>
              <div>
                <label htmlFor="vf-max-term" className={labelClass}>
                  Maksimum Taksit Sayısı (Ay)
                </label>
                <input
                  id="vf-max-term"
                  type="number"
                  min="1"
                  max="120"
                  className={`${inputClass} ${financingErrors.max_term_months ? 'border-error' : ''}`}
                  placeholder="72"
                  value={form.max_term_months}
                  onChange={(e) => setForm({ ...form, max_term_months: e.target.value })}
                />
                <p className={`text-[11px] mt-1 ${financingErrors.max_term_months ? 'text-error font-medium' : 'text-secondary'}`}>
                  {financingErrors.max_term_months || 'Müşterinin seçebileceği en yüksek vade'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="vf-rate" className={labelClass}>
                  {t('dash_label_rate')} (€)
                </label>
                <input
                  id="vf-rate"
                  type="number"
                  min="0"
                  className={`${inputClass} font-semibold text-accent-indigo ${financingErrors.monthly_rate ? 'border-error' : ''}`}
                  placeholder="1890"
                  value={form.monthly_rate}
                  onChange={(e) => setForm({ ...form, monthly_rate: e.target.value })}
                />
                {financingErrors.monthly_rate && (
                  <p className="text-[11px] mt-1 text-error font-medium">{financingErrors.monthly_rate}</p>
                )}
              </div>
              <div>
                <label htmlFor="vf-term" className={labelClass}>
                  {t('dash_label_term')} (Ay)
                </label>
                <input
                  id="vf-term"
                  type="number"
                  min={Math.max(1, parseInt(form.min_term_months, 10) || 12)}
                  max={Math.min(120, parseInt(form.max_term_months, 10) || 72)}
                  className={`${inputClass} ${financingErrors.term_months ? 'border-error' : ''}`}
                  placeholder="48"
                  value={form.term_months}
                  onChange={(e) => setForm({ ...form, term_months: e.target.value })}
                />
                <p className={`text-[11px] mt-1 ${financingErrors.term_months ? 'text-error font-medium' : 'text-secondary'}`}>
                  {financingErrors.term_months || `${form.min_term_months || 12} – ${form.max_term_months || 72} ay`}
                </p>
              </div>
              <div>
                <label htmlFor="vf-interest" className={labelClass}>
                  {t('dash_label_interest')} (%)
                </label>
                <input
                  id="vf-interest"
                  type="number"
                  step="0.01"
                  min="0"
                  max="25"
                  className={`${inputClass} ${financingErrors.interest_rate ? 'border-error' : ''}`}
                  placeholder="3.99"
                  value={form.interest_rate}
                  onChange={(e) => setForm({ ...form, interest_rate: e.target.value })}
                />
                <p className={`text-[11px] mt-1 ${financingErrors.interest_rate ? 'text-error font-medium' : 'text-secondary'}`}>
                  {financingErrors.interest_rate || '%0 – %25'}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: MEDIA & VISUAL GALLERY */}
        {activeTab === 'media' && (
          <div className="space-y-6">
            {/* Cover Photo */}
            <div className="p-4 rounded-2xl bg-white border border-border-subtle space-y-3">
              <div className="flex items-center justify-between">
                <label htmlFor="vf-cover" className="text-xs font-semibold text-primary uppercase tracking-wider">
                  Kapak Fotoğrafı
                </label>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-container-low hover:bg-surface-container border border-border-subtle text-xs font-semibold text-primary cursor-pointer transition-colors">
                  {uploadingImage ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                  <span>Bilgisayardan Yükle</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={onCoverUpload}
                    disabled={uploadingImage}
                    className="sr-only"
                  />
                </label>
              </div>

              {form.image_url && (
                <div className="relative aspect-[16/9] w-full rounded-xl overflow-hidden border border-border-subtle bg-surface-container-low">
                  <img src={form.image_url} alt="Kapak önizleme" className="w-full h-full object-cover" />
                  <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-lg bg-black/70 text-white text-[11px] font-semibold backdrop-blur-sm">
                    Kapak Görseli
                  </span>
                </div>
              )}

              <div className="relative">
                <LinkIcon className="w-4 h-4 text-secondary/60 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="vf-cover"
                  type="text"
                  value={form.image_url}
                  onChange={(e) => setForm({ ...form, image_url: e.target.value })}
                  className={`${inputClass} pl-10`}
                  placeholder="/uploads/... veya https://..."
                />
              </div>
            </div>

            {/* Gallery Manager */}
            <div className="p-4 rounded-2xl bg-white border border-border-subtle space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-primary uppercase tracking-wider">
                    Araç Galerisi ({galleryList.length} Fotoğraf)
                  </p>
                  <p className="text-xs text-secondary mt-0.5">
                    İstediğiniz fotoğrafı tek tıkla kapak yapabilir veya galeriden çıkarabilirsiniz.
                  </p>
                </div>
                <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary text-white hover:bg-secondary text-xs font-semibold cursor-pointer transition-colors">
                  {uploadingGallery ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                  <span>Çoklu Fotoğraf Yükle</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={onGalleryUpload}
                    disabled={uploadingGallery}
                    className="sr-only"
                  />
                </label>
              </div>

              {/* Add by URL */}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newPhotoUrl}
                  onChange={(e) => setNewPhotoUrl(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddPhotoUrl();
                    }
                  }}
                  className={inputClass}
                  placeholder="Fotoğraf URL'si yapıştırıp Ekle'ye basın..."
                />
                <button
                  type="button"
                  onClick={handleAddPhotoUrl}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-xl border border-border-subtle bg-surface-container-low hover:bg-surface-container text-xs font-semibold text-primary shrink-0 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>Ekle</span>
                </button>
              </div>

              {/* Thumbnail Grid */}
              {galleryList.length === 0 ? (
                <div className="py-10 text-center rounded-xl border border-dashed border-border-subtle text-xs text-secondary">
                  Henüz galeri fotoğrafı yok. Yukarıdan çoklu fotoğraf yükleyebilirsiniz.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {galleryList.map((url, idx) => {
                    const isCover = form.image_url === url;
                    return (
                      <div
                        key={`${url}-${idx}`}
                        className={`group relative aspect-[4/3] rounded-xl overflow-hidden border transition-all ${
                          isCover ? 'border-accent-indigo ring-2 ring-accent-indigo/30' : 'border-border-subtle'
                        }`}
                      >
                        <img src={url} alt={`Galeri ${idx + 1}`} className="w-full h-full object-cover" />
                        {isCover && (
                          <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-accent-indigo text-white text-[10px] font-semibold shadow">
                            Kapak
                          </span>
                        )}
                        <div className="absolute inset-x-0 bottom-0 p-2 bg-gradient-to-t from-black/75 via-black/40 to-transparent flex items-center justify-end gap-1.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                          {!isCover && (
                            <button
                              type="button"
                              onClick={() => handleSetAsCover(url)}
                              title="Kapak fotoğrafı yap"
                              className="p-1.5 rounded-lg bg-white/90 text-primary hover:bg-white transition-colors"
                            >
                              <Star className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleRemoveGalleryPhoto(idx)}
                            title="Fotoğrafı kaldır"
                            className="p-1.5 rounded-lg bg-white/90 text-error hover:bg-error hover:text-white transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </form>

      {/* Footer Actions */}
      <div className="px-6 py-4 border-t border-border-subtle bg-white flex items-center justify-between gap-3 shrink-0">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2.5 rounded-xl border border-border-subtle text-sm font-medium text-secondary hover:text-primary hover:bg-surface-container-low transition-colors"
        >
          {t('dash_btn_cancel')}
        </button>
        <div className="flex items-center gap-2">
          {activeTab !== 'media' && (
            <button
              type="button"
              onClick={() => setActiveTab(activeTab === 'general' ? 'finance' : 'media')}
              className="px-4 py-2.5 rounded-xl border border-border-subtle text-sm font-medium text-primary hover:bg-surface-container-low transition-colors"
            >
              Sonraki Adım →
            </button>
          )}
          <button
            type="submit"
            form="vehicle-editor-form"
            disabled={actionLoading}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-white text-sm font-semibold hover:bg-secondary active:scale-[0.99] transition-all disabled:opacity-60"
          >
            {actionLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>{editingId ? t('dash_btn_update') : t('dash_btn_publish')}</span>
          </button>
        </div>
      </div>
    </dialog>
  );
}
