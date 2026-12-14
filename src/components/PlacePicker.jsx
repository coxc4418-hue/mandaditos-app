import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, Crosshair, Map as MapIcon, Star, Home, Briefcase, MapPin, Check, Loader2, AlertTriangle, Store } from 'lucide-react';
import MapView from './Map.jsx';
import { usePlaceSearch, SearchInput, PlaceResults } from './PlaceSearch.jsx';
import { Button, useToast, cx } from './ui.jsx';
import { currentPosition, reverseGeocode, enAmazonas, sectorCercano, SEDE, PUERTO_AYACUCHO } from '../lib/geo.js';
import { useSession } from '../lib/session.jsx';

const ICON_FAV = { casa: Home, trabajo: Briefcase };

/**
 * Pantalla completa para elegir un punto dentro del estado Amazonas.
 * Devuelve { lat, lng, titulo, detalle, dir, sector }.
 */
export default function PlacePicker({ open, onClose, onPick, titulo = 'Elige el lugar', color = 'gold', valor, cerca }) {
  const { profile, dark } = useSession();
  const toast = useToast();
  const [q, setQ] = useState('');
  const [modoMapa, setModoMapa] = useState(false);
  const [centro, setCentro] = useState(null);
  const [punto, setPunto] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [gps, setGps] = useState(false);
  const near = cerca || valor || PUERTO_AYACUCHO;
  const { res, loading } = usePlaceSearch(q, near);
  const mapRef = useRef(null);
  const seq = useRef(0);

  useEffect(() => { if (open) { setQ(''); setModoMapa(false); setPunto(null); } }, [open]);

  // Al mover el mapa, se busca la dirección del centro.
  useEffect(() => {
    if (!modoMapa || !centro) return undefined;
    const id = ++seq.current;
    setCargando(true);
    const t = setTimeout(async () => {
      const r = await reverseGeocode(centro);
      if (id === seq.current) { setPunto(r); setCargando(false); }
    }, 450);
    return () => clearTimeout(t);
  }, [modoMapa, centro?.lat, centro?.lng]); // eslint-disable-line react-hooks/exhaustive-deps

  const elegir = (p) => {
    if (!enAmazonas(p)) { toast('Ese punto está fuera del estado Amazonas. Solo trabajamos dentro del estado.', 'bad'); return; }
    onPick({ lat: p.lat, lng: p.lng, titulo: p.titulo, detalle: p.detalle || '', dir: p.dir || p.titulo, sector: p.sector || sectorCercano(p) });
  };

  const miUbicacion = async () => {
    setGps(true);
    try {
      const p = await currentPosition();
      if (!enAmazonas(p)) { toast('Tu ubicación actual está fuera del estado Amazonas. Búscala o márcala en el mapa.', 'bad'); return; }
      setCentro(p); setModoMapa(true);
      setTimeout(() => mapRef.current?.flyTo(p, 17), 250);
    } catch (e) {
      toast(e.message, 'bad');
    } finally {
      setGps(false);
    }
  };

  const favs = profile?.favoritos || [];
  const accent = color === 'navy' ? 'bg-night-700' : 'gold-grad';

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[1300] flex flex-col bg-app" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 30 }} transition={{ duration: 0.22 }}>
          <div className="safe-top border-b border-line surface">
            <div className="mx-auto flex w-full max-w-2xl items-center gap-2 px-3 py-3">
              <button onClick={modoMapa ? () => setModoMapa(false) : onClose} className="grid size-11 shrink-0 place-items-center rounded-full surface-2" aria-label="Volver"><ArrowLeft className="size-5" /></button>
              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-[17px] font-bold">{titulo}</p>
                <p className="truncate text-xs text-ink-3">Solo dentro del estado Amazonas</p>
              </div>
            </div>
            {!modoMapa && (
              <div className="mx-auto w-full max-w-2xl px-3 pb-3">
                <SearchInput value={q} onChange={setQ} autoFocus placeholder="Sector, urbanización, comercio, escuela…" loading={loading} dot={color === 'navy' ? 'green' : 'gold'} />
              </div>
            )}
          </div>

          {!modoMapa ? (
            <div className="mx-auto w-full max-w-2xl flex-1 overflow-y-auto px-4 pb-10">
              <div className="grid grid-cols-2 gap-2 py-3">
                <button type="button" onClick={miUbicacion} className="flex items-center gap-2.5 rounded-2xl border border-line surface p-3 text-left active:scale-[.98]">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-sky/15 text-sky">{gps ? <Loader2 className="size-5 animate-spin" /> : <Crosshair className="size-5" />}</span>
                  <span className="min-w-0"><span className="block text-sm font-semibold leading-tight">Mi ubicación</span><span className="block truncate text-xs text-ink-3">Usar el GPS</span></span>
                </button>
                <button type="button" onClick={() => { setCentro(valor || near); setModoMapa(true); }} className="flex items-center gap-2.5 rounded-2xl border border-line surface p-3 text-left active:scale-[.98]">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-gold-500/15 text-gold-600"><MapIcon className="size-5" /></span>
                  <span className="min-w-0"><span className="block text-sm font-semibold leading-tight">En el mapa</span><span className="block truncate text-xs text-ink-3">Mover el pin</span></span>
                </button>
              </div>

              {q.trim().length < 2 ? (
                <>
                  {favs.length > 0 && (
                    <>
                      <p className="mb-1 mt-3 text-xs font-semibold uppercase tracking-wide text-ink-3">Tus lugares</p>
                      <ul className="divide-y divide-[var(--line)]">
                        {favs.map((f) => {
                          const I = ICON_FAV[f.tipo] || Star;
                          return (
                            <li key={`${f.lat}${f.lng}${f.nombre}`}>
                              <button type="button" onClick={() => elegir(f)} className="flex w-full items-center gap-3 py-3 text-left">
                                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-gold-500/15 text-gold-600"><I className="size-[18px]" /></span>
                                <span className="min-w-0 flex-1"><span className="block truncate font-medium">{f.nombre}</span><span className="block truncate text-xs text-ink-3">{f.dir}</span></span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </>
                  )}
                  <p className="mb-1 mt-4 text-xs font-semibold uppercase tracking-wide text-ink-3">Sugerencias</p>
                  <button type="button" onClick={() => elegir({ ...SEDE, dir: `${SEDE.titulo}, ${SEDE.detalle}` })} className="flex w-full items-center gap-3 py-3 text-left">
                    <span className="grid size-10 shrink-0 place-items-center rounded-full gold-grad text-white"><Store className="size-[18px]" /></span>
                    <span className="min-w-0 flex-1"><span className="block truncate font-medium">{SEDE.titulo}</span><span className="block truncate text-xs text-ink-3">{SEDE.detalle}</span></span>
                  </button>
                  <div className="mt-4 rounded-2xl surface-2 p-4 text-sm text-ink-2">
                    <p className="font-semibold text-ink">Consejo</p>
                    <p className="mt-1">Escribe el sector o urbanización (ej. <b>Escondido</b>, <b>Guaicaipuro</b>, <b>Alto Carinagua</b>) o un sitio conocido (escuela, bodega, plaza). Después podrás agregar un punto de referencia exacto.</p>
                  </div>
                </>
              ) : (
                <PlaceResults results={res} onPick={elegir} empty={!loading && (
                  <div className="py-10 text-center text-sm text-ink-3">
                    <MapPin className="mx-auto mb-2 size-6" />
                    No encontramos “{q}” en Amazonas.<br />Prueba con el sector o márcalo <button className="font-semibold text-gold-600" onClick={() => { setCentro(near); setModoMapa(true); }}>en el mapa</button>.
                  </div>
                )} />
              )}
            </div>
          ) : (
            <div className="relative flex-1">
              <MapView ref={mapRef} dark={dark} center={centro || near} zoom={16} onMoveEnd={setCentro} onMoveStart={() => setCargando(true)} />
              <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-full">
                <svg width="44" height="56" viewBox="0 0 34 44" style={{ filter: 'drop-shadow(0 6px 8px rgba(0,0,0,.35))' }}>
                  <path d="M17 43c0 0 15-15.6 15-26A15 15 0 0 0 2 17c0 10.4 15 26 15 26z" fill={color === 'navy' ? '#183170' : '#ff8a00'} stroke="#fff" strokeWidth="2.5" />
                  <circle cx="17" cy="17" r="5.5" fill="#fff" />
                </svg>
              </div>
              <button type="button" onClick={miUbicacion} aria-label="Mi ubicación" className="absolute right-3 top-3 grid size-12 place-items-center rounded-2xl surface shadow-lg border border-line">
                {gps ? <Loader2 className="size-5 animate-spin" /> : <Crosshair className="size-5" />}
              </button>
              <div className="absolute inset-x-0 bottom-0 p-3 safe-bottom">
                <div className="mx-auto max-w-xl rounded-3xl surface p-4 shadow-2xl border border-line">
                  {punto?.fuera ? (
                    <p className="flex items-center gap-2 text-sm font-medium text-bad"><AlertTriangle className="size-5 shrink-0" />Este punto está fuera del estado Amazonas.</p>
                  ) : (
                    <div className="flex items-start gap-3">
                      <span className={cx('mt-0.5 grid size-10 shrink-0 place-items-center rounded-full text-white', accent)}><MapPin className="size-5" /></span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold">{cargando || !punto ? 'Ubicando…' : punto.titulo}</p>
                        <p className="truncate text-xs text-ink-3">{cargando || !punto ? 'Mueve el mapa para colocar el pin' : punto.detalle}</p>
                      </div>
                    </div>
                  )}
                  <Button block className="mt-3" icon={Check} disabled={cargando || !punto || punto.fuera} onClick={() => elegir(punto)}>Confirmar este punto</Button>
                </div>
              </div>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
