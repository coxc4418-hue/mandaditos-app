import { useEffect, useRef, useState } from 'react';
import { MapPin, Search, X, Loader2 } from 'lucide-react';
import { searchPlaces, buscarLocal } from '../lib/geo.js';
import { km } from '../lib/format.js';
import { cx } from './ui.jsx';

/** Campo de búsqueda de direcciones con resultados en vivo (OpenStreetMap). */
export function usePlaceSearch(q, near) {
  const [res, setRes] = useState([]);
  const [loading, setLoading] = useState(false);
  const seq = useRef(0);
  useEffect(() => {
    const id = ++seq.current;
    if (q.trim().length < 2) { setRes([]); setLoading(false); return undefined; }
    // Catálogo local de Amazonas: al instante. Luego se completa con OpenStreetMap.
    setRes(buscarLocal(q, near, 7));
    if (q.trim().length < 3) { setLoading(false); return undefined; }
    setLoading(true);
    const t = setTimeout(async () => {
      const r = await searchPlaces(q, near);
      if (id === seq.current) { if (r.length) setRes(r); setLoading(false); }
    }, 350);
    return () => clearTimeout(t);
  }, [q, near?.lat, near?.lng]); // eslint-disable-line react-hooks/exhaustive-deps
  return { res, loading };
}

export function SearchInput({ value, onChange, placeholder, dot = 'gold', autoFocus, onFocus, inputRef, loading }) {
  return (
    <div className="relative">
      <span className={cx('absolute left-4 top-1/2 size-2.5 -translate-y-1/2 rounded-full', dot === 'green' ? 'bg-ok' : 'bg-gold-500')} />
      <input ref={inputRef} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} autoFocus={autoFocus} onFocus={onFocus}
        className="field h-12 pl-10 pr-10" />
      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-3">
        {loading ? <Loader2 className="size-4 animate-spin" /> : value ? (
          <button type="button" onClick={() => onChange('')} className="grid size-7 place-items-center rounded-full surface" aria-label="Borrar"><X className="size-3.5" /></button>
        ) : <Search className="size-4" />}
      </span>
    </div>
  );
}

export function PlaceResults({ results, onPick, empty }) {
  if (!results.length) return empty || null;
  return (
    <ul className="divide-y divide-[var(--line)]">
      {results.map((r) => (
        <li key={r.id}>
          <button type="button" onClick={() => onPick(r)} className="flex w-full items-center gap-3 py-3 text-left active:opacity-70">
            <span className="grid size-10 shrink-0 place-items-center rounded-full surface-2"><MapPin className="size-[18px] text-ink-2" /></span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{r.titulo}</span>
              <span className="block truncate text-xs text-ink-3">{r.detalle || 'Amazonas'}</span>
            </span>
            {r.distKm != null && <span className="shrink-0 text-xs text-ink-3">{km(r.distKm)}</span>}
          </button>
        </li>
      ))}
    </ul>
  );
}
