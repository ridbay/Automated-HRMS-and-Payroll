const parse = (iso?: string | null): Date | null => {
  if (!iso) return null;
  // Date-only strings are calendar days, not UTC instants: read them as local.
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(iso) ? `${iso}T00:00:00` : iso);
  return Number.isNaN(date.getTime()) ? null : date;
};

/** "2026-12-30" -> "30 Dec 2026" */
export const formatDate = (iso?: string | null): string => {
  const date = parse(iso);
  if (!date) return iso || '—';
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
};

/** Drops whatever the two ends share: "6–8 Jan 2027", "30 Dec 2026 – 2 Jan 2027". */
export const formatDateRange = (start?: string | null, end?: string | null): string => {
  const a = parse(start);
  const b = parse(end);
  if (!a || !b || start === end) return formatDate(start || end);
  if (a.getFullYear() !== b.getFullYear()) return `${formatDate(start)} – ${formatDate(end)}`;
  if (a.getMonth() !== b.getMonth()) {
    const from = a.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
    return `${from} – ${formatDate(end)}`;
  }
  return `${a.getDate()}–${formatDate(end)}`;
};

export const formatDays = (days: number): string => `${days} ${days === 1 ? 'day' : 'days'}`;

/** "Just now", "12m ago", "3h ago", "2d ago", then the date. */
export const timeAgo = (iso?: string | null): string => {
  const date = parse(iso);
  if (!date) return '';
  const minutes = Math.floor((Date.now() - date.getTime()) / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (minutes < 24 * 60) return `${Math.floor(minutes / 60)}h ago`;
  if (minutes < 7 * 24 * 60) return `${Math.floor(minutes / (24 * 60))}d ago`;
  return formatDate(iso);
};
