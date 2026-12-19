import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  GripVertical,
  Pencil,
  Trash2,
  ExternalLink,
  Calendar,
  Gauge,
  Images,
} from 'lucide-react';

const CUSTOMER_SITE_URL = import.meta.env.VITE_CUSTOMER_SITE_URL || 'http://localhost:5173';

export default function VehicleCardRow({
  item,
  onEdit,
  onDeleteRequest,
  onToggleStatus,
  togglingId,
  canDrag,
  t,
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id, disabled: !canDrag });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 20 : 1,
  };

  const photoCount = Array.isArray(item.images) ? item.images.length : item.image_url ? 1 : 0;
  const publicUrl = `${CUSTOMER_SITE_URL}/icerik/${item.slug || item.id}`;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`group flex flex-col lg:flex-row lg:items-center gap-4 p-4 bg-white border rounded-2xl transition-all ${
        isDragging
          ? 'border-accent-indigo shadow-xl scale-[1.01] ring-2 ring-accent-indigo/20'
          : 'border-border-subtle hover:border-secondary/35 hover:shadow-sm'
      } ${!item.status ? 'bg-[#fafaf8]' : ''}`}
    >
      {/* Left: Drag handle + Thumbnail */}
      <div className="flex items-center gap-3 shrink-0">
        {canDrag && (
          <button
            type="button"
            {...attributes}
            {...listeners}
            aria-label="Sıralamak için sürükleyin"
            title="Sıralamak için sürükleyin"
            className="p-2 rounded-xl text-secondary/60 hover:text-primary hover:bg-surface-container-low cursor-grab active:cursor-grabbing touch-none"
          >
            <GripVertical className="w-4 h-4" />
          </button>
        )}

        <div className="relative w-32 sm:w-40 h-24 rounded-xl overflow-hidden border border-border-subtle bg-surface-container-low shrink-0">
          {item.image_url ? (
            <img
              src={item.image_url}
              alt={item.title}
              loading="lazy"
              className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 ${
                !item.status ? 'grayscale opacity-75' : ''
              }`}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-[11px] font-medium text-secondary">
              {t('dash_no_img')}
            </div>
          )}
          <span className="absolute bottom-1.5 right-1.5 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-black/70 text-white text-[10px] font-semibold backdrop-blur-sm">
            <Images className="w-3 h-3" />
            {photoCount}
          </span>
        </div>
      </div>

      {/* Middle: Vehicle info */}
      <div className="flex-1 min-w-0 space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-base font-semibold text-primary truncate">{item.title}</h3>
          {item.category && (
            <span className="px-2 py-0.5 rounded-md bg-surface-container-low border border-border-subtle text-[11px] font-medium text-secondary">
              {item.category}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-secondary">
          {item.year && (
            <span className="inline-flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-secondary/70" />
              {item.year}
            </span>
          )}
          {item.mileage !== null && item.mileage !== undefined && (
            <span className="inline-flex items-center gap-1">
              <Gauge className="w-3.5 h-3.5 text-secondary/70" />
              {parseFloat(item.mileage).toLocaleString('de-DE')} km
            </span>
          )}
          {item.price && (
            <span className="font-semibold text-primary">
              €{parseFloat(item.price).toLocaleString('de-DE')}
            </span>
          )}
          {item.monthly_rate && (
            <span className="px-2 py-0.5 rounded-md bg-accent-indigo/10 text-accent-indigo font-semibold">
              €{parseFloat(item.monthly_rate).toLocaleString('de-DE')} / ay
            </span>
          )}
        </div>
      </div>

      {/* Right: Quick Status Toggle + Action Buttons */}
      <div className="flex flex-wrap items-center justify-between lg:justify-end gap-3 pt-3 lg:pt-0 border-t lg:border-t-0 border-border-subtle shrink-0">
        {/* 1-Click Publish Status Switch */}
        <button
          type="button"
          role="switch"
          aria-checked={Boolean(item.status)}
          disabled={togglingId === item.id}
          onClick={() => onToggleStatus(item)}
          className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all disabled:opacity-50 ${
            item.status
              ? 'bg-accent-emerald/10 border-accent-emerald/25 text-accent-emerald hover:bg-accent-emerald/15'
              : 'bg-surface-container-low border-border-subtle text-secondary hover:bg-surface-container'
          }`}
          title="Yayın durumunu değiştir"
        >
          <span
            className={`w-2 h-2 rounded-full ${item.status ? 'bg-accent-emerald' : 'bg-secondary/50'}`}
          />
          <span>{item.status ? 'Yayında' : 'Pasif'}</span>
        </button>

        <div className="flex items-center gap-1.5">
          <a
            href={publicUrl}
            target="_blank"
            rel="noopener noreferrer"
            title="Müşteri sitesinde görüntüle"
            className="p-2 rounded-xl border border-border-subtle text-secondary hover:text-primary hover:bg-surface-container-low transition-colors"
          >
            <ExternalLink className="w-4 h-4" />
          </a>
          <button
            type="button"
            onClick={() => onEdit(item)}
            title="Aracı düzenle"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border-subtle bg-white hover:bg-primary hover:text-white hover:border-primary text-xs font-semibold text-primary transition-colors"
          >
            <Pencil className="w-3.5 h-3.5" />
            <span>Düzenle</span>
          </button>
          <button
            type="button"
            onClick={() => onDeleteRequest(item)}
            title="Aracı sil"
            aria-label={`${item.title} aracını sil`}
            className="p-2 rounded-xl border border-border-subtle text-secondary hover:text-error hover:bg-error/10 hover:border-error/25 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
