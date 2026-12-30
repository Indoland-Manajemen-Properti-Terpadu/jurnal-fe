/** Display-only formatters shared by the dashboard widgets. */

const idr = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});
const idrCompact = new Intl.NumberFormat('id-ID', {
  notation: 'compact',
  maximumFractionDigits: 1,
});
const enCompact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });
const dateFmtId = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});
const dateFmtEn = new Intl.DateTimeFormat('en-US', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});
export const timeFmtId = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});
export const timeFmtEn = new Intl.DateTimeFormat('en-US', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});

export const formatIDR = (v: number) => idr.format(v);
export const formatCount = (v: number, lang: 'id' | 'en' = 'id') =>
  v.toLocaleString(lang === 'en' ? 'en-US' : 'id-ID');
export const formatCompact = (v: number, lang: 'id' | 'en' = 'id') =>
  `Rp ${(lang === 'en' ? enCompact : idrCompact).format(v)}`;
export const formatDate = (iso?: string | null, lang: 'id' | 'en' = 'id') => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return (lang === 'en' ? dateFmtEn : dateFmtId).format(d);
};
