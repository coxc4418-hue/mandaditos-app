import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { Truck, MapPin, Flag, MessageCircle, Crosshair, Radio, LocateFixed } from 'lucide-react';
import { Badge, cx, useToast } from '../../components/ui.jsx';
import { useGPS } from '../../lib/gps.js';
import { useSession } from '../../lib/session.jsx';
import { watchConductores } from '../../lib/api.js';
import { SERVICIOS, ESTADOS } from '../../lib/servicios.js';
import { toDate, hace } from '../../lib/format.js';
import { PUERTO_AYACUCHO } from '../../lib/geo.js';
import { useAdmin } from './AdminApp.jsx';

const MapView = lazy(() => import('../../components/Map.jsx'));

const EN_RUTA = ['asignado', 'en_camino', 'en_curso'];
const VIVO_MS = 5 * 60000; // posición de menos de 5 min = con señal
const COLOR = { libre: '#16a34a', servicio: '#ff8a00', ocupado: '#64748b', sin: '#94a3b8' };
const COLOR_EST = { confirmado: '#0ea5e9', asignado: '#8b5cf6', en_camino: '#ff8a00', en_curso: '#16a34a' };

const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ini = (n = '') => n.split(' ').filter(Boolean).slice(0, 2).map((x) => x[0]).join('').toUpperCase();

/** Estado del conductor para el mapa. */
function estadoConductor(c, viajes) {
  const t = toDate(c.pos?.t)?.getTime() || 0;
  const vivo = Date.now() - t < VIVO_MS;
  const v = viajes.find((p) => p.conductorId === c.id);
  if (!vivo) return { k: 'sin', t: c.pos ? 'Sin señal' : 'Sin ubicación', vivo, v };
  if (v) return { k: 'servicio', t: ESTADOS[v.estado]?.t || 'En servicio', vivo, v };
  if (c.disponible === false) return { k: 'ocupado', t: 'No disponible', vivo, v };
  return { k: 'libre', t: 'Disponible', vivo, v };
}

const carHTML = (color, txt, apagado) => `<div style="display:flex;flex-direction:column;align-items:center;${apagado ? 'opacity:.55' : ''}">
  <div style="width:34px;height:34px;border-radius:50%;background:${color};border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.35);display:grid;place-items:center;color:#fff;font:700 12px system-ui">${esc(txt)}</div>
  <div style="width:0;height:0;border-left:6px solid transparent;border-right:6px solid transparent;border-top:8px solid ${color};margin-top:-2px"></div></div>`;
const puntoHTML = (color, letra) => `<div style="width:22px;height:22px;border-radius:7px;background:${color};border:2px solid #fff;box-shadow:0 1px 5px rgba(0,0,0,.35);display:grid;place-items:center;color:#fff;font:800 11px system-ui">${letra}</div>`;

/** Monitor en vivo: conductores con GPS y viajes activos sobre el mapa. */
export default function MapaAdmin() {
  const { dark } = useSession();
  const { pedidos } = useAdmin();
  const [conductores, setConductores] = useState(null);
  const [sel, setSel] = useState(null); // { tipo: 'c'|'p', id }
  const [filtro, setFiltro] = useState('todo');
  const [, tick] = useState(0);
  const mapa = useRef(null);
  const encuadrado = useRef(false);
  const toast = useToast();
  // Mi ubicación (la de quien mira el panel), punto azul en el mapa.
  const yo = useGPS({ cadaMs: 15000, cadaM: 20 });
  const irAMi = () => {
    if (yo.pos) { mapa.current?.flyTo(yo.pos, 16); return; }
    toast(yo.error === 'denegado' ? 'Permite la ubicación en el navegador para verte en el mapa' : 'Buscando tu ubicación…', yo.error ? 'bad' : 'info');
  };

  useEffect(() => watchConductores(setConductores), []);
  // Refresca "hace X min" y quién perdió señal.
  useEffect(() => { const t = setInterval(() => tick((n) => n + 1), 30000); return () => clearInterval(t); }, []);

  const viajes = useMemo(() => (pedidos || []).filter((p) => [...EN_RUTA, 'confirmado'].includes(p.estado) && p.origen), [pedidos]);
  const enRuta = viajes.filter((p) => EN_RUTA.includes(p.estado));
  const lista = useMemo(() => (conductores || []).filter((c) => c.activo !== false).map((c) => ({ c, e: estadoConductor(c, enRuta) })), [conductores, enRuta]);
  const conPos = lista.filter((x) => x.c.pos?.lat);
  const cuenta = { libre: 0, servicio: 0, ocupado: 0, sin: 0 };
  lista.forEach((x) => { cuenta[x.e.k] += 1; });

  const verC = filtro !== 'viajes';
  const verV = filtro !== 'conductores';

  const markers = [
    ...(verC ? conPos.map(({ c, e }) => ({
      id: `c-${c.id}`, lat: c.pos.lat, lng: c.pos.lng, anchor: 'bottom', z: sel?.id === c.id ? 30 : e.vivo ? 20 : 10,
      html: carHTML(COLOR[e.k], ini(c.nombre), !e.vivo), onClick: () => setSel({ tipo: 'c', id: c.id })
    })) : []),
    ...(verV ? viajes.flatMap((p) => [
      { id: `o-${p.id}`, lat: p.origen.lat, lng: p.origen.lng, z: 5, html: puntoHTML(COLOR_EST[p.estado] || '#0ea5e9', 'R'), onClick: () => setSel({ tipo: 'p', id: p.id }) },
      p.destino && { id: `d-${p.id}`, lat: p.destino.lat, lng: p.destino.lng, z: 5, html: puntoHTML('#1e3a8a', 'E'), onClick: () => setSel({ tipo: 'p', id: p.id }) }
    ].filter(Boolean)) : [])
  ];
  const lines = verV ? viajes.flatMap((p) => {
    const ls = [];
    if (p.destino) ls.push({ id: `r-${p.id}`, coords: [p.origen, p.destino], color: COLOR_EST[p.estado] || '#0ea5e9' });
    const c = (conductores || []).find((x) => x.id === p.conductorId);
    if (c?.pos?.lat && verC && EN_RUTA.includes(p.estado)) {
      const meta = p.estado === 'en_curso' ? (p.destino || p.origen) : p.origen;
      ls.push({ id: `c-${p.id}`, coords: [c.pos, meta], color: '#64748b', dashed: true });
    }
    return ls;
  }) : [];

  // Encuadre inicial con todo lo que hay.
  useEffect(() => {
    if (encuadrado.current || !conductores) return;
    const pts = [...conPos.map((x) => x.c.pos), ...viajes.flatMap((p) => [p.origen, p.destino].filter(Boolean))];
    if (!pts.length) return;
    const t = setTimeout(() => { mapa.current?.fitTo(pts, { top: 60, bottom: 60, left: 60, right: 60 }); encuadrado.current = true; }, 400);
    return () => clearTimeout(t);
  }, [conductores, viajes.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const irA = (pts) => { if (pts.length) mapa.current?.fitTo(pts, { top: 80, bottom: 80, left: 60, right: 60 }); };
  const elegirC = (c) => { setSel({ tipo: 'c', id: c.id }); if (c.pos?.lat) mapa.current?.flyTo(c.pos, 16); };
  const elegirP = (p) => {
    setSel({ tipo: 'p', id: p.id });
    const c = (conductores || []).find((x) => x.id === p.conductorId);
    irA([p.origen, p.destino, c?.pos?.lat ? c.pos : null].filter(Boolean));
  };

  return (
    <div className="flex h-full flex-col lg:flex-row" data-mapa-admin>
      <div className="relative min-h-[46vh] flex-1 lg:min-h-0">
        <Suspense fallback={<div className="skeleton h-full" />}>
          <MapView ref={mapa} dark={dark} center={PUERTO_AYACUCHO} zoom={13} markers={markers} lines={lines} me={yo.pos} sinLimite className="absolute inset-0" />
        </Suspense>
        <div className="pointer-events-none absolute inset-x-2 top-2 flex flex-wrap gap-1.5">
          {[['todo', 'Todo'], ['conductores', 'Conductores'], ['viajes', 'Viajes']].map(([v, t]) => (
            <button key={v} type="button" onClick={() => setFiltro(v)} className={cx('pointer-events-auto rounded-full px-3 py-1.5 text-xs font-bold shadow', filtro === v ? 'gold-grad text-white' : 'surface text-ink-2')}>{t}</button>
          ))}
          <span className="pointer-events-auto ml-auto inline-flex items-center gap-1.5 rounded-full surface px-3 py-1.5 text-xs font-semibold shadow"><Radio className="size-3.5 animate-pulse text-emerald-500" />En vivo</span>
        </div>
        <div className="pointer-events-none absolute bottom-7 left-2 right-36 flex flex-wrap gap-1.5 text-[11px] font-semibold">
          {[['libre', 'Disponibles'], ['servicio', 'En servicio'], ['ocupado', 'No disponibles'], ['sin', 'Sin señal']].map(([k, t]) => (
            <span key={k} className="inline-flex items-center gap-1 rounded-full surface px-2 py-1 shadow"><span className="size-2.5 rounded-full" style={{ background: COLOR[k] }} />{t} <b data-cuenta={k}>{cuenta[k]}</b></span>
          ))}
        </div>
        <div className="absolute bottom-9 right-2 flex flex-col items-end gap-2">
          <button type="button" onClick={() => mapa.current?.flyTo(PUERTO_AYACUCHO, 13)} data-centrar
            className="flex h-10 items-center gap-1.5 rounded-full surface px-3.5 text-xs font-bold shadow-lg" title="Volver a Puerto Ayacucho"><Crosshair className="size-4" />Centrar</button>
          <button type="button" onClick={irAMi} data-mi-ubicacion
            className={cx('flex h-10 items-center gap-1.5 rounded-full px-3.5 text-xs font-bold shadow-lg', yo.pos ? 'bg-sky text-white' : 'surface text-ink-3')} title="Ir a mi ubicación"><LocateFixed className="size-4" />Mi ubicación</button>
        </div>
      </div>

      <aside className="max-h-[54vh] shrink-0 overflow-y-auto border-t border-line p-3 lg:max-h-none lg:w-[380px] lg:border-l lg:border-t-0">
        <p className="mb-2 px-1 text-xs font-bold uppercase tracking-wide text-ink-3">Viajes activos · {viajes.length}</p>
        {viajes.length === 0 && <p className="mb-4 rounded-2xl surface-2 p-3 text-sm text-ink-3">No hay viajes en curso ahora.</p>}
        <div className="mb-4 space-y-2">
          {viajes.map((p) => {
            const c = (conductores || []).find((x) => x.id === p.conductorId);
            return (
              <div key={p.id} className={cx('rounded-2xl border p-3 text-sm transition', sel?.tipo === 'p' && sel.id === p.id ? 'border-gold-500 bg-gold-500/10' : 'border-line surface')} data-viaje={p.id}>
                <button type="button" onClick={() => elegirP(p)} className="block w-full text-left">
                  <span className="flex items-center gap-2"><b className="truncate">{SERVICIOS[p.servicio]?.nombre}</b><Badge tone={ESTADOS[p.estado]?.tone}>{ESTADOS[p.estado]?.t}</Badge><span className="ml-auto text-xs text-ink-3">{p.codigo}</span></span>
                  <span className="mt-1 flex items-center gap-1 truncate text-xs"><MapPin className="size-3.5 shrink-0 text-gold-600" />{p.origen?.titulo}</span>
                  {p.destino && <span className="flex items-center gap-1 truncate text-xs"><Flag className="size-3.5 shrink-0 text-night-600 dark:text-night-300" />{p.destino.titulo}</span>}
                  <span className="mt-1 flex items-center gap-1 text-xs text-ink-2"><Truck className="size-3.5" />{p.asignado?.conductor || 'Sin conductor asignado'}{c && !c.pos ? ' · sin ubicación' : ''}</span>
                </button>
                <Link to={`/admin/c/${p.id}`} className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-gold-600"><MessageCircle className="size-3.5" />Abrir chat</Link>
              </div>
            );
          })}
        </div>

        <p className="mb-2 px-1 text-xs font-bold uppercase tracking-wide text-ink-3">Conductores · {lista.length}</p>
        {conductores === null && <div className="skeleton h-16 rounded-2xl" />}
        <div className="space-y-1.5">
          {[...lista].sort((a, b) => ['servicio', 'libre', 'ocupado', 'sin'].indexOf(a.e.k) - ['servicio', 'libre', 'ocupado', 'sin'].indexOf(b.e.k)).map(({ c, e }) => (
            <button key={c.id} type="button" onClick={() => elegirC(c)} data-conductor-mapa={c.id} data-estado={e.k}
              className={cx('flex w-full items-center gap-3 rounded-2xl border p-2.5 text-left text-sm', sel?.tipo === 'c' && sel.id === c.id ? 'border-gold-500 bg-gold-500/10' : 'border-line surface')}>
              <span className="grid size-9 shrink-0 place-items-center rounded-full text-xs font-bold text-white" style={{ background: COLOR[e.k] }}>{ini(c.nombre)}</span>
              <span className="min-w-0 flex-1">
                <b className="block truncate">{c.nombre}</b>
                <span className="block truncate text-xs text-ink-3">{e.t}{e.v ? ` · ${e.v.codigo}` : ''}{c.pos?.t ? ` · ${hace(c.pos.t)}` : ''}</span>
              </span>
              {c.placa && <span className="shrink-0 text-xs text-ink-3">{c.placa}</span>}
            </button>
          ))}
        </div>
        <p className="mt-3 px-1 text-[11px] text-ink-3">La ubicación llega cuando el conductor tiene la app abierta con el GPS activo (cada ~30 s). Si pasa más de 5 min sin datos sale como “sin señal”.</p>
      </aside>
    </div>
  );
}
