// Lightweight inline SVG icon set — no external icon fonts or CDNs.
const base = {
  width: 20,
  height: 20,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
};

export const SearchIcon = (p) => (
  <svg {...base} {...p}><circle cx="11" cy="11" r="7" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>
);
export const MapPinIcon = (p) => (
  <svg {...base} {...p}><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" /><circle cx="12" cy="10" r="3" /></svg>
);
export const TagIcon = (p) => (
  <svg {...base} {...p}><path d="M20.59 13.41 11 3.83 3.83 11 13.41 20.59a2 2 0 0 0 2.83 0l4.35-4.35a2 2 0 0 0 0-2.83Z" /><circle cx="7.5" cy="7.5" r="1" fill="currentColor" stroke="none" /></svg>
);
export const PlusIcon = (p) => (
  <svg {...base} {...p}><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
);
export const ClipboardIcon = (p) => (
  <svg {...base} {...p}><rect x="6" y="4" width="12" height="17" rx="2" /><path d="M9 4V3a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v1" /><line x1="9" y1="11" x2="15" y2="11" /><line x1="9" y1="15" x2="15" y2="15" /></svg>
);
export const SparklesIcon = (p) => (
  <svg {...base} {...p}><path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8" /></svg>
);
export const ShieldIcon = (p) => (
  <svg {...base} {...p}><path d="M12 2 4 5v6c0 5 3.4 8.7 8 11 4.6-2.3 8-6 8-11V5l-8-3Z" /><path d="m9 12 2 2 4-4" /></svg>
);
export const LogOutIcon = (p) => (
  <svg {...base} {...p}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></svg>
);
export const ChevronLeftIcon = (p) => (
  <svg {...base} {...p}><polyline points="15 18 9 12 15 6" /></svg>
);
export const ChevronRightIcon = (p) => (
  <svg {...base} {...p}><polyline points="9 18 15 12 9 6" /></svg>
);
export const ImageIcon = (p) => (
  <svg {...base} {...p}><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="m21 15-5-5L5 21" /></svg>
);
export const UsersIcon = (p) => (
  <svg {...base} {...p}><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></svg>
);
export const CheckCircleIcon = (p) => (
  <svg {...base} {...p}><circle cx="12" cy="12" r="10" /><polyline points="8 12 11 15 16 9" /></svg>
);
export const XCircleIcon = (p) => (
  <svg {...base} {...p}><circle cx="12" cy="12" r="10" /><line x1="9" y1="9" x2="15" y2="15" /><line x1="15" y1="9" x2="9" y2="15" /></svg>
);
export const ZapIcon = (p) => (
  <svg {...base} {...p}><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" /></svg>
);
export const BoxIcon = (p) => (
  <svg {...base} {...p}><path d="M21 8 12 3 3 8l9 5 9-5Z" /><path d="M3 8v8l9 5 9-5V8" /><path d="M12 13v8" /></svg>
);
export const InboxIcon = (p) => (
  <svg {...base} {...p}><polyline points="22 12 16 12 14 15 10 15 8 12 2 12" /><path d="M5.5 5h13l3.5 7v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-6l3.5-7Z" /></svg>
);
export const AlertIcon = (p) => (
  <svg {...base} {...p}><path d="M12 2 1 21h22L12 2Z" /><line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" /></svg>
);

// Category → icon mapping used across cards, forms and filters.
export const CATEGORY_ICONS = {
  electronics: (p) => (
    <svg {...base} {...p}><rect x="4" y="4" width="16" height="12" rx="2" /><line x1="8" y1="20" x2="16" y2="20" /><line x1="12" y1="16" x2="12" y2="20" /></svg>
  ),
  bags: (p) => (
    <svg {...base} {...p}><path d="M6 8h12l1 12H5L6 8Z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></svg>
  ),
  documents: (p) => (
    <svg {...base} {...p}><path d="M14 3v5h5" /><path d="M6 3h8l5 5v13H6V3Z" /><line x1="9" y1="13" x2="15" y2="13" /><line x1="9" y1="17" x2="15" y2="17" /></svg>
  ),
  accessories: (p) => (
    <svg {...base} {...p}><circle cx="12" cy="8" r="5" /><path d="M9 13 6 21l6-3 6 3-3-8" /></svg>
  ),
  keys: (p) => (
    <svg {...base} {...p}><circle cx="8" cy="8" r="4" /><path d="m10.5 10.5 9.5 9.5M15 15l2-2M18 18l2-2" /></svg>
  ),
  clothing: (p) => (
    <svg {...base} {...p}><path d="M8 4 4 7v3h3v10h10V10h3V7l-4-3-3 2h-2L8 4Z" /></svg>
  ),
  other: (p) => (
    <svg {...base} {...p}><circle cx="5" cy="12" r="1.5" fill="currentColor" stroke="none" /><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" /><circle cx="19" cy="12" r="1.5" fill="currentColor" stroke="none" /></svg>
  ),
};

export function CategoryIcon({ category, ...rest }) {
  const Icon = CATEGORY_ICONS[category] || CATEGORY_ICONS.other;
  return <Icon {...rest} />;
}
