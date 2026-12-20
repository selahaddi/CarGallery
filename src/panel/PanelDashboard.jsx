import { useEffect, useState, useRef, useMemo } from 'react';
import { supabase } from '../supabaseClient';
import { useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Car,
  ReceiptText,
  Plus,
  Search,
  Bell,
  X,
  LogOut,
  ExternalLink,
  Menu,
  Loader2,
  GripVertical,
  CheckCircle2,
  TrendingUp,
  EyeOff,
  AlertTriangle,
  Globe,
} from 'lucide-react';
import { useLanguage } from '../LanguageContext';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { restrictToVerticalAxis, restrictToWindowEdges } from '@dnd-kit/modifiers';
import VehicleFormDrawer from './VehicleFormDrawer';
import VehicleCardRow from './VehicleCardRow';
import OffersTable from './OffersTable';

const CUSTOMER_SITE_URL = import.meta.env.VITE_CUSTOMER_SITE_URL || 'http://localhost:5173';

const EMPTY_FORM = {
  title: '',
  slug: '',
  summary: '',
  body: '',
  image_url: '',
  category: '',
  tags: '',
  status: true,
  year: '',
  mileage: '',
  price: '',
  down_payment: '',
  monthly_rate: '',
  interest_rate: '',
  term_months: '',
  min_term_months: '12',
  max_term_months: '72',
  phone: '',
  features: '',
  images: '',
};

export default function PanelDashboard() {
  const [session, setSession] = useState(null);
  const [activeSection, setActiveSection] = useState('inventory'); // 'overview' | 'inventory' | 'offers'
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [contents, setContents] = useState([]);
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Toast notifications
  const [toast, setToast] = useState(null);

  // Editor Drawer state
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [actionLoading, setActionLoading] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingGallery, setUploadingGallery] = useState(false);

  // Quick status toggle state
  const [togglingId, setTogglingId] = useState(null);

  // Delete confirmation dialog state
  const [deleteTarget, setDeleteTarget] = useState(null);
  const confirmDialogRef = useRef(null);

  // Inventory filters & sort
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'active' | 'passive'
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sortBy, setSortBy] = useState('custom');

  const navigate = useNavigate();
  const { language, setLanguage, t } = useLanguage();

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const showToast = (title, message, tone = 'info') => {
    setToast({ title, message, tone });
    setTimeout(() => setToast(null), 4500);
  };

  const fetchContents = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('contents')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error) {
      const sorted = (data || []).sort((a, b) => {
        const orderA = a.sort_order ?? 999999;
        const orderB = b.sort_order ?? 999999;
        if (orderA !== orderB) return orderA - orderB;
        return new Date(b.created_at) - new Date(a.created_at);
      });
      setContents(sorted);
    }
    setLoading(false);
  };

  const fetchOffers = async () => {
    const { data, error } = await supabase
      .from('offers')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);
    if (!error) {
      setOffers(data || []);
    }
  };

  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(({ data: { session: s } }) => {
      if (!mounted) return;
      if (!s) {
        navigate('/login', { replace: true });
      } else {
        setSession(s);
        fetchContents();
        fetchOffers();
      }
    });

    const channel = supabase
      .channel('panel-offers-realtime')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'offers' },
        (payload) => {
          const newOffer = payload.new;
          showToast(
            'Yeni Müşteri Teklifi',
            `${newOffer.customer_name} — ${newOffer.car_title || 'Araç'}`,
            'indigo'
          );
          setOffers((prev) => [newOffer, ...prev]);
        }
      )
      .subscribe();

    return () => {
      mounted = false;
      supabase.removeChannel(channel);
    };
  }, [navigate]);

  // Open/close native delete confirmation dialog
  useEffect(() => {
    const dialog = confirmDialogRef.current;
    if (!dialog) return;
    if (deleteTarget && !dialog.open) {
      dialog.showModal();
    } else if (!deleteTarget && dialog.open) {
      dialog.close();
    }
  }, [deleteTarget]);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate('/login', { replace: true });
  };

  const openCreateDrawer = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setDrawerOpen(true);
  };

  const openEditDrawer = (content) => {
    setEditingId(content.id);
    setForm({
      title: content.title || '',
      slug: content.slug || '',
      summary: content.summary || '',
      body: content.body || '',
      image_url: content.image_url || '',
      category: content.category || '',
      tags: Array.isArray(content.tags) ? content.tags.join(', ') : '',
      status: content.status ?? true,
      year: content.year ?? '',
      mileage: content.mileage ?? '',
      price: content.price ?? '',
      down_payment: content.down_payment ?? '',
      monthly_rate: content.monthly_rate ?? '',
      interest_rate: content.interest_rate ?? '',
      term_months: content.term_months ?? '',
      min_term_months: content.min_term_months ?? '12',
      max_term_months: content.max_term_months ?? '72',
      phone: content.phone || '',
      features: Array.isArray(content.features) ? content.features.join(', ') : '',
      images: Array.isArray(content.images) ? content.images.join('\n') : '',
    });
    setDrawerOpen(true);
  };

  const handleCoverUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
      const { error: uploadError } = await supabase.storage.from('images').upload(fileName, file);
      if (uploadError) throw uploadError;
      const { data } = supabase.storage.from('images').getPublicUrl(fileName);
      setForm((prev) => ({ ...prev, image_url: data.publicUrl }));
      showToast('Görsel Yüklendi', 'Kapak fotoğrafı güncellendi.', 'success');
    } catch (error) {
      showToast('Yükleme Hatası', error.message, 'error');
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleGalleryUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploadingGallery(true);
    try {
      const uploadedUrls = [];
      for (const file of files) {
        const fileExt = file.name.split('.').pop();
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
        const { error: uploadError } = await supabase.storage.from('images').upload(fileName, file);
        if (uploadError) throw uploadError;
        const { data } = supabase.storage.from('images').getPublicUrl(fileName);
        uploadedUrls.push(data.publicUrl);
      }
      setForm((prev) => {
        const existing = prev.images ? prev.images.trim() : '';
        const combined = existing ? `${existing}\n${uploadedUrls.join('\n')}` : uploadedUrls.join('\n');
        return {
          ...prev,
          image_url: prev.image_url || uploadedUrls[0],
          images: combined,
        };
      });
      showToast('Galeri Güncellendi', `${uploadedUrls.length} yeni fotoğraf eklendi.`, 'success');
    } catch (error) {
      showToast('Yükleme Hatası', error.message, 'error');
    } finally {
      setUploadingGallery(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setActionLoading(true);

    const generatedSlug = form.slug
      ? form.slug.trim()
      : form.title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)+/g, '');

    const dataToSave = {
      title: form.title,
      slug: generatedSlug,
      summary: form.summary,
      body: form.body,
      image_url: form.image_url,
      category: form.category,
      status: form.status,
      tags: form.tags ? form.tags.split(',').map((tag) => tag.trim()).filter(Boolean) : [],
      year: form.year ? parseInt(form.year, 10) : null,
      mileage: form.mileage ? parseInt(form.mileage, 10) : null,
      price: form.price ? parseFloat(form.price) : null,
      down_payment: form.down_payment ? parseFloat(form.down_payment) : null,
      monthly_rate: form.monthly_rate ? parseFloat(form.monthly_rate) : null,
      interest_rate: form.interest_rate ? parseFloat(form.interest_rate) : null,
      term_months: form.term_months ? parseInt(form.term_months, 10) : null,
      min_term_months: form.min_term_months !== '' ? parseInt(form.min_term_months, 10) : 12,
      max_term_months: form.max_term_months !== '' ? parseInt(form.max_term_months, 10) : 72,
      phone: form.phone || null,
      features: form.features ? form.features.split(',').map((f) => f.trim()).filter(Boolean) : [],
      images: form.images ? form.images.split('\n').map((img) => img.trim()).filter(Boolean) : [],
    };

    if (editingId) {
      const { error } = await supabase.from('contents').update(dataToSave).eq('id', editingId);
      if (!error) {
        setDrawerOpen(false);
        setEditingId(null);
        setForm(EMPTY_FORM);
        await fetchContents();
        showToast('Araç Güncellendi', `"${dataToSave.title}" başarıyla kaydedildi.`, 'success');
      } else {
        showToast('Kayıt Hatası', error.message, 'error');
      }
    } else {
      const { error } = await supabase.from('contents').insert([dataToSave]);
      if (!error) {
        setDrawerOpen(false);
        setForm(EMPTY_FORM);
        await fetchContents();
        showToast('Araç Eklendi', `"${dataToSave.title}" envantere eklendi.`, 'success');
      } else {
        showToast('Ekleme Hatası', error.message, 'error');
      }
    }
    setActionLoading(false);
  };

  const handleToggleStatus = async (item) => {
    setTogglingId(item.id);
    const nextStatus = !item.status;
    const { error } = await supabase.from('contents').update({ status: nextStatus }).eq('id', item.id);
    if (!error) {
      setContents((prev) =>
        prev.map((c) => (c.id === item.id ? { ...c, status: nextStatus } : c))
      );
      showToast(
        nextStatus ? 'Araç Yayına Alındı' : 'Araç Pasife Alındı',
        item.title,
        nextStatus ? 'success' : 'info'
      );
    }
    setTogglingId(null);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setDeleteTarget(null);
    const { error } = await supabase.from('contents').delete().eq('id', target.id);
    if (!error) {
      setContents((prev) => prev.filter((c) => c.id !== target.id));
      showToast('Araç Silindi', `"${target.title}" envanterden kaldırıldı.`, 'info');
    } else {
      showToast('Silme Hatası', error.message, 'error');
    }
  };

  const handleDragEnd = async (event) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    let newOrder = [];
    setContents((items) => {
      const oldIndex = items.findIndex((i) => i.id === active.id);
      const newIndex = items.findIndex((i) => i.id === over.id);
      const reordered = arrayMove(items, oldIndex, newIndex);
      newOrder = reordered;
      return reordered;
    });

    if (newOrder.length > 0) {
      await Promise.all(
        newOrder.map((item, idx) =>
          supabase.from('contents').update({ sort_order: idx }).eq('id', item.id)
        )
      );
      showToast('Sıralama Kaydedildi', 'Vitrin sırası müşteri sitesine yansıtıldı.', 'success');
    }
  };

  // Derived stats & categories
  const existingCategories = useMemo(() => {
    const set = new Set(contents.map((c) => c.category).filter(Boolean));
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'tr'));
  }, [contents]);

  const activeCount = useMemo(() => contents.filter((c) => c.status).length, [contents]);
  const passiveCount = contents.length - activeCount;

  const activePortfolioVal = useMemo(
    () => contents.filter((c) => c.status).reduce((sum, c) => sum + (parseFloat(c.price) || 0), 0),
    [contents]
  );

  const formattedPortfolio =
    activePortfolioVal >= 1_000_000
      ? `€${(activePortfolioVal / 1_000_000).toFixed(2)}M`
      : `€${Math.round(activePortfolioVal).toLocaleString('de-DE')}`;

  const canDrag =
    sortBy === 'custom' &&
    !searchTerm.trim() &&
    statusFilter === 'all' &&
    categoryFilter === 'all';

  const displayedContents = useMemo(() => {
    const filtered = contents.filter((item) => {
      if (statusFilter === 'active' && !item.status) return false;
      if (statusFilter === 'passive' && item.status) return false;
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const match =
          (item.title || '').toLowerCase().includes(q) ||
          (item.category || '').toLowerCase().includes(q) ||
          String(item.year || '').includes(q);
        if (!match) return false;
      }
      return true;
    });

    if (sortBy === 'custom') return filtered;
    return [...filtered].sort((a, b) => {
      if (sortBy === 'price_desc') return (b.price || 0) - (a.price || 0);
      if (sortBy === 'price_asc') return (a.price || 0) - (b.price || 0);
      if (sortBy === 'year_desc') return (b.year || 0) - (a.year || 0);
      if (sortBy === 'year_asc') return (a.year || 0) - (b.year || 0);
      if (sortBy === 'mileage_asc') return (a.mileage || 0) - (b.mileage || 0);
      if (sortBy === 'mileage_desc') return (b.mileage || 0) - (a.mileage || 0);
      if (sortBy === 'name_asc') return (a.title || '').localeCompare(b.title || '', 'tr');
      if (sortBy === 'oldest') return new Date(a.created_at) - new Date(b.created_at);
      return new Date(b.created_at) - new Date(a.created_at);
    });
  }, [contents, searchTerm, statusFilter, categoryFilter, sortBy]);

  const navItems = [
    { id: 'overview', label: 'Genel Bakış', icon: LayoutDashboard, badge: null },
    { id: 'inventory', label: 'Araç Envanteri', icon: Car, badge: contents.length },
    { id: 'offers', label: 'Gelen Teklifler', icon: ReceiptText, badge: offers.length },
  ];

  const sectionTitles = {
    overview: { title: 'Genel Bakış', subtitle: 'Galeri performans özeti ve son aktiviteler' },
    inventory: { title: 'Araç Envanteri', subtitle: 'Vitrin araçlarını ekleyin, düzenleyin ve sürükleyerek sıralayın' },
    offers: { title: 'Gelen Teklifler', subtitle: 'Müşterilerden gelen finansman ve araç taleplerini takip edin' },
  };

  if (loading && contents.length === 0) {
    return (
      <div className="min-h-screen bg-[#f6f6f4] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-xs font-medium text-secondary">Yönetim paneli yükleniyor...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f6f6f4] text-primary flex">
      {/* Mobile Sidebar Backdrop */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-xs z-40 lg:hidden"
          onClick={() => setMobileNavOpen(false)}
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-dvh w-64 bg-white border-r border-border-subtle flex flex-col transition-transform duration-200 ${
          mobileNavOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand */}
        <div className="px-5 py-5 border-b border-border-subtle flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-primary text-white flex items-center justify-center font-bold text-sm">
              AR
            </div>
            <div>
              <div className="font-semibold text-sm text-primary leading-tight">AutoRaten</div>
              <div className="text-[11px] font-medium text-accent-indigo">Galeri Yönetimi</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-secondary hover:bg-surface-container-low"
            aria-label="Menüyü kapat"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Primary CTA */}
        <div className="p-4">
          <button
            type="button"
            onClick={() => {
              setMobileNavOpen(false);
              openCreateDrawer();
            }}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-secondary active:scale-[0.99] transition-all shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Yeni Araç Ekle</span>
          </button>
        </div>

        {/* Nav Links */}
        <nav className="flex-1 px-3 space-y-1 overflow-y-auto" aria-label="Panel menüsü">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveSection(item.id);
                  setMobileNavOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[#f2f2ef] text-primary font-semibold'
                    : 'text-secondary hover:text-primary hover:bg-[#fafaf8]'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 ${active ? 'text-primary' : 'text-secondary/75'}`} />
                  <span>{item.label}</span>
                </span>
                {item.badge !== null && (
                  <span
                    className={`px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                      active ? 'bg-primary text-white' : 'bg-surface-container-low text-secondary'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}

          <div className="pt-4 mt-4 border-t border-border-subtle">
            <a
              href={CUSTOMER_SITE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold text-secondary hover:text-primary hover:bg-[#fafaf8] transition-colors"
            >
              <span className="flex items-center gap-2.5">
                <Globe className="w-4 h-4" />
                <span>Müşteri Sitesini Aç</span>
              </span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </nav>

        {/* Bottom Employee & Language Footer */}
        <div className="p-4 border-t border-border-subtle space-y-3 bg-[#fafaf8]">
          {/* Language Pills */}
          <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-border-subtle">
            {['tr', 'en', 'de'].map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => setLanguage(lang)}
                className={`flex-1 py-1 rounded-lg text-[11px] font-semibold uppercase transition-colors ${
                  language === lang
                    ? 'bg-primary text-white'
                    : 'text-secondary hover:text-primary'
                }`}
              >
                {lang}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-primary truncate">
                {session?.user?.email || 'Galeri Yöneticisi'}
              </p>
              <p className="text-[10px] text-secondary">Yetkili Oturum</p>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              title={t('btn_signout')}
              aria-label={t('btn_signout')}
              className="p-2 rounded-xl border border-border-subtle bg-white text-secondary hover:text-error hover:border-error/30 hover:bg-error/10 transition-colors shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Workspace Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-[#f6f6f4]/90 backdrop-blur-md border-b border-border-subtle px-4 sm:px-8 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Menüyü aç"
              className="lg:hidden p-2 rounded-xl border border-border-subtle bg-white text-primary"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-semibold text-primary tracking-tight truncate">
                {sectionTitles[activeSection].title}
              </h1>
              <p className="text-xs text-secondary hidden sm:block truncate">
                {sectionTitles[activeSection].subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <a
              href={CUSTOMER_SITE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border-subtle bg-white hover:bg-surface-container-low text-xs font-semibold text-primary transition-colors"
            >
              <span>Siteyi Gör</span>
              <ExternalLink className="w-3.5 h-3.5 text-secondary" />
            </a>
            <button
              type="button"
              onClick={openCreateDrawer}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-secondary transition-colors shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Yeni Araç</span>
            </button>
          </div>
        </header>

        {/* Live Toast */}
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-5 right-5 z-50 w-80 bg-white border border-border-subtle rounded-2xl shadow-xl p-4 flex items-start gap-3"
          >
            <div
              className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                toast.tone === 'error'
                  ? 'bg-error/10 text-error'
                  : toast.tone === 'success'
                  ? 'bg-accent-emerald/15 text-accent-emerald'
                  : 'bg-accent-indigo/15 text-accent-indigo'
              }`}
            >
              {toast.tone === 'success' ? (
                <CheckCircle2 className="w-4 h-4" />
              ) : (
                <Bell className="w-4 h-4" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-primary">{toast.title}</p>
              <p className="text-xs text-secondary mt-0.5 break-words">{toast.message}</p>
            </div>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Bildirimi kapat"
              className="text-secondary hover:text-primary"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Content Body */}
        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto space-y-6">
          {/* KPI Cards (shown on Overview & Inventory) */}
          {activeSection !== 'offers' && (
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4" aria-label="Özet metrikler">
              <div className="bg-white border border-border-subtle rounded-2xl p-4 sm:p-5">
                <div className="flex items-center justify-between text-secondary">
                  <span className="text-xs font-medium">Toplam Araç</span>
                  <Car className="w-4 h-4 text-secondary/70" />
                </div>
                <div className="text-2xl sm:text-3xl font-semibold text-primary mt-2">{contents.length}</div>
                <div className="text-[11px] text-accent-emerald font-medium mt-1">
                  {activeCount} araç yayında
                </div>
              </div>

              <div className="bg-white border border-border-subtle rounded-2xl p-4 sm:p-5">
                <div className="flex items-center justify-between text-secondary">
                  <span className="text-xs font-medium">Aktif Portföy</span>
                  <TrendingUp className="w-4 h-4 text-accent-indigo" />
                </div>
                <div className="text-2xl sm:text-3xl font-semibold text-accent-indigo mt-2">
                  {formattedPortfolio}
                </div>
                <div className="text-[11px] text-secondary mt-1">Yayındaki araçların toplamı</div>
              </div>

              <div className="bg-white border border-border-subtle rounded-2xl p-4 sm:p-5">
                <div className="flex items-center justify-between text-secondary">
                  <span className="text-xs font-medium">Gelen Teklifler</span>
                  <ReceiptText className="w-4 h-4 text-accent-emerald" />
                </div>
                <div className="text-2xl sm:text-3xl font-semibold text-primary mt-2">{offers.length}</div>
                <button
                  type="button"
                  onClick={() => setActiveSection('offers')}
                  className="text-[11px] text-accent-indigo font-semibold hover:underline mt-1"
                >
                  Teklifleri incele →
                </button>
              </div>

              <div className="bg-white border border-border-subtle rounded-2xl p-4 sm:p-5">
                <div className="flex items-center justify-between text-secondary">
                  <span className="text-xs font-medium">Pasif / Satıldı</span>
                  <EyeOff className="w-4 h-4 text-secondary/70" />
                </div>
                <div className="text-2xl sm:text-3xl font-semibold text-primary mt-2">{passiveCount}</div>
                <div className="text-[11px] text-secondary mt-1">Vitrinde gizli araçlar</div>
              </div>
            </section>
          )}

          {/* OVERVIEW VIEW */}
          {activeSection === 'overview' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-primary">Son Gelen Teklifler</h2>
                <button
                  type="button"
                  onClick={() => setActiveSection('offers')}
                  className="text-xs font-semibold text-accent-indigo hover:underline"
                >
                  Tümünü Gör →
                </button>
              </div>
              <OffersTable offers={offers} compact />

              <div className="flex items-center justify-between pt-2">
                <h2 className="text-base font-semibold text-primary">Vitrin Araçları (İlk 5)</h2>
                <button
                  type="button"
                  onClick={() => setActiveSection('inventory')}
                  className="text-xs font-semibold text-accent-indigo hover:underline"
                >
                  Tüm Envanteri Yönet →
                </button>
              </div>
              <div className="space-y-3">
                {contents.slice(0, 5).map((item) => (
                  <VehicleCardRow
                    key={item.id}
                    item={item}
                    onEdit={openEditDrawer}
                    onDeleteRequest={setDeleteTarget}
                    onToggleStatus={handleToggleStatus}
                    togglingId={togglingId}
                    canDrag={false}
                    t={t}
                  />
                ))}
              </div>
            </div>
          )}

          {/* INVENTORY VIEW */}
          {activeSection === 'inventory' && (
            <section className="space-y-4">
              {/* Toolbar */}
              <div className="bg-white border border-border-subtle rounded-2xl p-4 flex flex-col gap-3">
                <div className="flex flex-col md:flex-row md:items-center gap-3">
                  {/* Search */}
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-secondary/60 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="Araç adı, kategori veya yıl ara..."
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border-subtle bg-[#fafaf8] text-sm text-primary focus:outline-none focus:bg-white focus:border-accent-indigo transition-all"
                    />
                  </div>

                  {/* Category Filter */}
                  <select
                    aria-label="Kategori filtresi"
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl border border-border-subtle bg-[#fafaf8] text-xs font-medium text-primary focus:outline-none focus:border-accent-indigo cursor-pointer"
                  >
                    <option value="all">Tüm Kategoriler</option>
                    {existingCategories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>

                  {/* Sort Select */}
                  <select
                    aria-label="Sıralama"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl border border-border-subtle bg-[#fafaf8] text-xs font-medium text-primary focus:outline-none focus:border-accent-indigo cursor-pointer"
                  >
                    <option value="custom">Vitrin Sırası (Sürükle-Bırak)</option>
                    <option value="newest">En Yeni Eklenen</option>
                    <option value="price_desc">Fiyat: Yüksekten Düşüğe</option>
                    <option value="price_asc">Fiyat: Düşükten Yükseğe</option>
                    <option value="year_desc">Model Yılı: Yeni → Eski</option>
                    <option value="mileage_asc">Kilometre: Düşük → Yüksek</option>
                    <option value="name_asc">Alfabetik (A-Z)</option>
                  </select>
                </div>

                {/* Status Filter Pills + Drag Info */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border-subtle/60">
                  <div className="flex items-center gap-1.5">
                    {[
                      { id: 'all', label: `Tümü (${contents.length})` },
                      { id: 'active', label: `Yayında (${activeCount})` },
                      { id: 'passive', label: `Pasif (${passiveCount})` },
                    ].map((pill) => (
                      <button
                        key={pill.id}
                        type="button"
                        onClick={() => setStatusFilter(pill.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                          statusFilter === pill.id
                            ? 'bg-primary text-white'
                            : 'bg-surface-container-low text-secondary hover:text-primary'
                        }`}
                      >
                        {pill.label}
                      </button>
                    ))}
                  </div>

                  {canDrag ? (
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-secondary">
                      <GripVertical className="w-3.5 h-3.5" />
                      <span>Satırları tutup sürükleyerek vitrin sırasını değiştirebilirsiniz</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setSortBy('custom');
                        setSearchTerm('');
                        setStatusFilter('all');
                        setCategoryFilter('all');
                      }}
                      className="text-[11px] font-semibold text-accent-indigo hover:underline"
                    >
                      Sürükle-bırak sıralamaya dön
                    </button>
                  )}
                </div>
              </div>

              {/* Vehicle Rows */}
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleDragEnd}
                modifiers={[restrictToVerticalAxis, restrictToWindowEdges]}
              >
                <SortableContext
                  items={displayedContents.map((item) => item.id)}
                  strategy={verticalListSortingStrategy}
                >
                  <div className="space-y-3">
                    {displayedContents.map((item) => (
                      <VehicleCardRow
                        key={item.id}
                        item={item}
                        onEdit={openEditDrawer}
                        onDeleteRequest={setDeleteTarget}
                        onToggleStatus={handleToggleStatus}
                        togglingId={togglingId}
                        canDrag={canDrag}
                        t={t}
                      />
                    ))}
                  </div>
                </SortableContext>
              </DndContext>

              {displayedContents.length === 0 && (
                <div className="bg-white border border-border-subtle rounded-2xl py-16 px-6 text-center">
                  <p className="text-sm font-semibold text-primary">Eşleşen araç bulunamadı</p>
                  <p className="text-xs text-secondary mt-1">
                    Filtreleri temizleyebilir veya yeni bir araç ekleyebilirsiniz.
                  </p>
                </div>
              )}
            </section>
          )}

          {/* OFFERS VIEW */}
          {activeSection === 'offers' && <OffersTable offers={offers} />}
        </main>
      </div>

      {/* Add / Edit Slide-Over Drawer */}
      <VehicleFormDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        form={form}
        setForm={setForm}
        editingId={editingId}
        onSubmit={handleSubmit}
        actionLoading={actionLoading}
        onCoverUpload={handleCoverUpload}
        uploadingImage={uploadingImage}
        onGalleryUpload={handleGalleryUpload}
        uploadingGallery={uploadingGallery}
        existingCategories={existingCategories}
        t={t}
      />

      {/* Native Accessible Delete Confirmation Dialog */}
      <dialog
        ref={confirmDialogRef}
        className="panel-dialog panel-confirm"
        aria-labelledby="confirm-delete-title"
        onCancel={(e) => {
          e.preventDefault();
          setDeleteTarget(null);
        }}
        onClick={(e) => {
          if (e.target === confirmDialogRef.current) {
            setDeleteTarget(null);
          }
        }}
      >
        <div className="p-6 space-y-4">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-error/10 text-error flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h1 id="confirm-delete-title" className="text-base font-semibold text-primary">
                Aracı silmek istediğinize emin misiniz?
              </h1>
              <p className="text-xs text-secondary mt-1 leading-relaxed">
                <strong className="text-primary">{deleteTarget?.title}</strong> kaydı kalıcı olarak
                kaldırılacak ve müşteri sitesinden düşecektir.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              autoFocus
              onClick={() => setDeleteTarget(null)}
              className="px-4 py-2 rounded-xl border border-border-subtle text-xs font-semibold text-primary hover:bg-surface-container-low transition-colors"
            >
              Vazgeç
            </button>
            <button
              type="button"
              onClick={confirmDelete}
              className="px-4 py-2 rounded-xl bg-error text-white text-xs font-semibold hover:bg-error/90 transition-colors"
            >
              Evet, Sil
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
