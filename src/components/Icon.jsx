import {
  Plus, Minus, ArrowLeft, ArrowRight, ArrowDown, ChevronLeft, ChevronRight, ChevronDown,
  X, Menu, Maximize, LayoutGrid, GalleryHorizontal, Languages, LogOut, ExternalLink,
  CircleAlert, CircleCheck,
} from 'lucide-react';

/**
 * Eski Material Symbols adlarını yerel lucide-react ikonlarına eşler.
 * (Google Fonts'tan ikon fontu yüklenmez → ziyaretçi IP'si Google'a gitmez, ~4 MB tasarruf.)
 */
const ICONS = {
  add: Plus,
  remove: Minus,
  arrow_back: ArrowLeft,
  arrow_forward: ArrowRight,
  east: ArrowRight,
  west: ArrowLeft,
  south: ArrowDown,
  chevron_left: ChevronLeft,
  chevron_right: ChevronRight,
  expand_more: ChevronDown,
  close: X,
  menu: Menu,
  fit_screen: Maximize,
  grid_view: LayoutGrid,
  view_carousel: GalleryHorizontal,
  language: Languages,
  logout: LogOut,
  open_in_new: ExternalLink,
  error: CircleAlert,
  check_circle: CircleCheck,
};

const SIZE_CLASSES = { 'text-xs': 12, 'text-sm': 14, 'text-base': 16, 'text-lg': 18, 'text-xl': 20, 'text-2xl': 24 };

export default function Icon({ name, className = '', size, strokeWidth = 1.5, ...rest }) {
  const Cmp = ICONS[name];
  if (!Cmp) return null;

  // Tailwind font-size sınıfından piksel boyutunu çıkar (text-[15px], text-xl, ...)
  let px = size;
  const remaining = [];
  for (const cls of className.split(/\s+/).filter(Boolean)) {
    const m = cls.match(/^text-\[(\d+)px\]$/);
    if (m && px === undefined) px = Number(m[1]);
    else if (SIZE_CLASSES[cls] && px === undefined) px = SIZE_CLASSES[cls];
    else remaining.push(cls);
  }

  return (
    <Cmp
      size={px ?? 16}
      strokeWidth={strokeWidth}
      className={`inline-block shrink-0 align-middle ${remaining.join(' ')}`.trim()}
      aria-hidden="true"
      {...rest}
    />
  );
}
