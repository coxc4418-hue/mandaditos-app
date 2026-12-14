const bsF = new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const usd = (n) => `${Number(n) < 0 ? '-' : ''}$${bsF.format(Math.abs(Number(n) || 0))}`;
export const bs = (n) => `Bs ${bsF.format(Number(n) || 0)}`;
export const num = (n, d = 1) => new Intl.NumberFormat('es-VE', { maximumFractionDigits: d }).format(Number(n) || 0);
export const km = (n) => (n < 1 ? `${Math.round(n * 1000)} m` : `${num(n, 1)} km`);
export const mins = (n) => {
  const m = Math.max(1, Math.round(n));
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`;
};

export function toDate(v) {
  if (!v) return null;
  if (v instanceof Date) return v;
  if (typeof v.toDate === 'function') return v.toDate();
  if (typeof v === 'number') return new Date(v);
  if (v.seconds) return new Date(v.seconds * 1000);
  if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)) return new Date(`${v}T12:00:00`);
  return new Date(v);
}
export const fecha = (v, opts = { dateStyle: 'medium' }) => {
  const d = toDate(v);
  return d ? new Intl.DateTimeFormat('es-VE', opts).format(d) : '—';
};
export const fechaHora = (v) => fecha(v, { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
export const hora = (v) => fecha(v, { hour: '2-digit', minute: '2-digit' });

export function hace(v) {
  const d = toDate(v);
  if (!d) return '—';
  const s = Math.round((Date.now() - d.getTime()) / 1000);
  if (s < 45) return 'hace un momento';
  if (s < 3600) return `hace ${Math.round(s / 60)} min`;
  if (s < 86400) return `hace ${Math.round(s / 3600)} h`;
  return `hace ${Math.round(s / 86400)} d`;
}

export const telLimpio = (t = '') => {
  let d = String(t).replace(/\D/g, '');
  if (d.startsWith('0')) d = '58' + d.slice(1);
  if (d.length === 10 && d.startsWith('4')) d = '58' + d;
  return d;
};
export const waLink = (tel, text = '') => `https://wa.me/${telLimpio(tel)}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
export const iniciales = (n = '') => n.trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('') || 'VT';
