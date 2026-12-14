import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import { Timestamp } from 'firebase/firestore';
import {
  ArrowLeft, ArrowRight, MapPin, Flag, Pencil, Route as RouteIcon, Clock, CalendarClock, Zap, Users, UserRound, Phone,
  ImagePlus, X, Send, Star, Check, Loader2, Package, Wallet, ShoppingCart, Minus, Plus, LocateFixed
} from 'lucide-react';
import { Button, Field, Sheet, useAction, useToast, cx } from '../../components/ui.jsx';
import PlacePicker from '../../components/PlacePicker.jsx';
import MapView from '../../components/Map.jsx';
import { VehiculoCarrusel, VehiculoArt } from '../../components/Vehiculos.jsx';
import { useSession } from '../../lib/session.jsx';
import { SERVICIOS, VEHICULOS, TAMANOS, metodosDe, metodoTxt } from '../../lib/servicios.js';
import { LISTA_MONEDAS, MONEDAS, cop } from '../../lib/moneda.js';

const monedaGuardada = () => { try { const m = localStorage.getItem('md-moneda'); return MONEDAS[m] ? m : 'usd'; } catch { return 'usd'; } };
import { route, currentPosition, reverseGeocode, enAmazonas } from '../../lib/geo.js';
import { crearPedido, enviarCliente, updateUser } from '../../lib/api.js';
import { compressImage } from '../../lib/images.js';
import { km, mins, fechaHora } from '../../lib/format.js';

const PASOS = ['servicio', 'ruta', 'vehiculo', 'detalles', 'resumen'];
const TITULOS = { servicio: '¿Qué necesitas?', ruta: '¿Dónde y hacia dónde?', vehiculo: 'Elige tu vehículo', detalles: 'Detalles del pedido', resumen: 'Revisa y envía' };
const BORRADOR = 'md-borrador';

const leerBorrador = () => { try { return JSON.parse(sessionStorage.getItem(BORRADOR)) || null; } catch { return null; } };

function localDT(d) {
  const z = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}T${z(d.getHours())}:${z(d.getMinutes())}`;
}

function Contador({ value, onChange, min = 1, max = 60 }) {
  return (
    <div className="flex items-center gap-2">
      <button type="button" onClick={() => onChange(Math.max(min, value - 1))} className="grid size-11 place-items-center rounded-xl surface-2" aria-label="Menos"><Minus className="size-4" /></button>
      <span className="w-12 text-center font-display text-xl font-bold">{value}</span>
      <button type="button" onClick={() => onChange(Math.min(max, value + 1))} className="grid size-11 place-items-center rounded-xl surface-2" aria-label="Más"><Plus className="size-4" /></button>
    </div>
  );
}

function PuntoBtn({ tipo, valor, label, placeholder, onClick, onRef, refTxt, onFav }) {
  const I = tipo === 'origen' ? MapPin : Flag;
  return (
    <div className={cx('rounded-3xl border-2 p-3 transition', valor ? 'border-line surface' : 'border-dashed border-gold-500/50 bg-gold-500/5')}>
      <button type="button" onClick={onClick} className="flex w-full items-center gap-3 text-left" data-punto={tipo}>
        <span className={cx('grid size-11 shrink-0 place-items-center rounded-2xl text-white', tipo === 'origen' ? 'gold-grad' : 'bg-night-700')}><I className="size-5" /></span>
        <span className="min-w-0 flex-1">
          <span className="block text-xs font-semibold uppercase tracking-wide text-ink-3">{label}</span>
          <span className={cx('block truncate font-semibold', !valor && 'text-ink-3')}>{valor ? valor.titulo : placeholder}</span>
          {valor && <span className="block truncate text-xs text-ink-3">{valor.sector || valor.detalle}</span>}
        </span>
        <Pencil className="size-4 shrink-0 text-ink-3" />
      </button>
      {valor && (
        <div className="mt-2.5 flex items-center gap-2 pl-14">
          <input value={refTxt} onChange={(e) => onRef(e.target.value)} maxLength={200} placeholder="Punto de referencia (casa azul, frente a…)" className="field h-10 py-2 text-sm" />
          {onFav && <button type="button" onClick={onFav} className="grid size-10 shrink-0 place-items-center rounded-xl surface-2 text-gold-600" aria-label="Guardar en mis lugares" title="Guardar en mis lugares"><Star className="size-4" /></button>}
        </div>
      )}
    </div>
  );
}

export default function Pedir() {
  const [sp] = useSearchParams();
  const nav = useNavigate();
  const toast = useToast();
  const { profile, user, dark, config } = useSession();
  const b0 = useMemo(() => leerBorrador(), []);
  const sInicial = SERVICIOS[sp.get('s')] ? sp.get('s') : b0?.servicio || null;
  const [paso, setPaso] = useState(sInicial ? (b0?.servicio === sInicial && b0?.paso ? b0.paso : 'ruta') : 'servicio');
  const [servicio, setServicio] = useState(sInicial);
  const [origen, setOrigen] = useState(b0?.servicio === sInicial ? b0?.origen || null : null);
  const [destino, setDestino] = useState(b0?.servicio === sInicial ? b0?.destino || null : null);
  const [refO, setRefO] = useState(b0?.refO || '');
  const [refD, setRefD] = useState(b0?.refD || '');
  const [vehiculo, setVehiculo] = useState(b0?.servicio === sInicial ? b0?.vehiculo || null : null);
  const [f, setF] = useState(() => ({ detalles: '', tamano: 'pequeno', pasajeros: 1, ayudantes: 0, recibeNombre: '', recibeTel: '', compra: '', cuando: 'ahora', fecha: '', regreso: '', moneda: monedaGuardada(), pago: metodosDe(monedaGuardada())[0].v, ...(b0?.f || {}) }));
  const [foto, setFoto] = useState('');
  const [picker, setPicker] = useState(null);
  const [ruta, setRuta] = useState(null);
  const [rutaLoading, setRutaLoading] = useState(false);
  const [run, busy] = useAction();
  const fileRef = useRef(null);
  const S = SERVICIOS[servicio];
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e?.target ? e.target.value : e }));
  const destinoOpcional = servicio === 'mandado';

  // Borrador por si se recarga la página
  useEffect(() => {
    try { sessionStorage.setItem(BORRADOR, JSON.stringify({ servicio, paso, origen, destino, refO, refD, vehiculo, f })); } catch { /* sin storage */ }
  }, [servicio, paso, origen, destino, refO, refD, vehiculo, f]);

  // Ruta y distancia
  useEffect(() => {
    if (!origen || !destino) { setRuta(null); return undefined; }
    let vivo = true;
    setRutaLoading(true);
    route([origen, destino]).then((r) => { if (vivo) { setRuta(r); setRutaLoading(false); } });
    return () => { vivo = false; };
  }, [origen?.lat, origen?.lng, destino?.lat, destino?.lng]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { window.scrollTo({ top: 0 }); }, [paso]);

  // GPS: al llegar al paso de la ruta se pide el permiso y se propone la ubicación actual como punto de recogida.
  const [gps, setGps] = useState({ estado: 'idle' }); // idle | buscando | ok | denegado | fuera | error
  const ubicarme = async (silencioso) => {
    setGps({ estado: 'buscando' });
    try {
      const p = await currentPosition();
      if (!enAmazonas(p)) { setGps({ estado: 'fuera' }); return; }
      const lugar = await reverseGeocode(p);
      setOrigen({ ...lugar, gps: true });
      setGps({ estado: 'ok' });
    } catch (e) {
      setGps({ estado: /denegado/i.test(e.message) ? 'denegado' : 'error' });
      if (!silencioso) toast(e.message, 'bad');
    }
  };
  const gpsPedido = useRef(false);
  useEffect(() => {
    if (paso !== 'ruta' || origen || gpsPedido.current) return;
    gpsPedido.current = true;
    ubicarme(true);
  }, [paso]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (S && vehiculo && !S.vehiculos.includes(vehiculo)) setVehiculo(null);
  }, [servicio]); // eslint-disable-line react-hooks/exhaustive-deps

  const idx = PASOS.indexOf(paso);
  const atras = () => (idx <= 0 || (idx === 1 && sp.get('s')) ? nav(-1) : setPaso(PASOS[idx - 1]));

  const validar = () => {
    if (paso === 'servicio' && !servicio) return 'Elige un servicio';
    if (paso === 'ruta') {
      if (!origen) return servicio === 'viaje' || servicio === 'especial' ? 'Indica dónde te buscamos' : 'Indica dónde buscamos';
      if (!destino && !destinoOpcional) return 'Indica el destino';
    }
    if (paso === 'vehiculo' && !vehiculo) return 'Elige un vehículo';
    if (paso === 'detalles') {
      if (f.detalles.trim().length < 4) return 'Cuéntanos brevemente qué necesitas';
      if (f.cuando === 'programado') {
        if (!f.fecha) return 'Elige la fecha y hora';
        if (new Date(f.fecha).getTime() < Date.now() - 5 * 60000) return 'La fecha programada ya pasó';
      }
      if (S.pide.recibe && f.recibeTel && f.recibeTel.replace(/\D/g, '').length < 10) return 'El teléfono de quien recibe no es válido';
    }
    return null;
  };
  const siguiente = () => {
    const err = validar();
    if (err) { toast(err, 'bad'); return; }
    setPaso(PASOS[idx + 1]);
  };

  const [fav, setFav] = useState(null);
  const [favNombre, setFavNombre] = useState('');
  const guardarFav = (p) => { setFav(p); setFavNombre(/casa/i.test(p.titulo) ? p.titulo : ''); };
  const confirmarFav = async () => {
    const nombre = favNombre.trim();
    if (!nombre) { toast('Escribe un nombre', 'bad'); return; }
    const p = fav;
    const tipo = /casa/i.test(nombre) ? 'casa' : /trabajo|oficina/i.test(nombre) ? 'trabajo' : 'otro';
    const favs = [{ nombre: nombre.slice(0, 40), tipo, lat: p.lat, lng: p.lng, titulo: p.titulo, detalle: p.detalle || '', dir: p.dir || p.titulo, sector: p.sector || '' },
      ...(profile.favoritos || []).filter((x) => x.nombre !== nombre)].slice(0, 10);
    const ok = await run(() => updateUser(user.uid, { favoritos: favs }), 'Guardado en tus lugares');
    setFav(null);
    return ok;
  };

  const enviar = () => run(async () => {
    const data = {
      servicio, servicioNombre: S.nombre, vehiculo,
      origen: { ...origen, ref: refO.trim() },
      destino: destino ? { ...destino, ref: refD.trim() } : null,
      distKm: ruta ? Math.round(ruta.distKm * 10) / 10 : null,
      durMin: ruta ? Math.round(ruta.durMin) : null,
      detalles: f.detalles.trim(),
      cuando: f.cuando,
      fechaHora: f.cuando === 'programado' && f.fecha ? Timestamp.fromDate(new Date(f.fecha)) : null,
      pago: f.pago,
      moneda: f.moneda || 'usd',
      ...(S.pide.tamano ? { tamano: f.tamano } : {}),
      ...(S.pide.pasajeros ? { pasajeros: Number(f.pasajeros) || 1 } : {}),
      ...(S.pide.ayudantes ? { ayudantes: Number(f.ayudantes) || 0 } : {}),
      ...(S.pide.recibe && (f.recibeNombre || f.recibeTel) ? { recibe: { nombre: f.recibeNombre.trim(), telefono: f.recibeTel.trim() } } : {}),
      ...(S.pide.compra && Number(f.compra) > 0 ? { compraUsd: Number(f.compra) } : {}),
      ...(S.pide.regreso && f.regreso ? { regreso: Timestamp.fromDate(new Date(f.regreso)) } : {})
    };
    const id = await crearPedido({ ...profile, uid: user.uid }, data);
    if (foto) {
      try { await enviarCliente({ id }, { ...profile, uid: user.uid }, { texto: 'Foto de referencia del pedido', img: foto }); } catch { /* la foto se puede reenviar por el chat */ }
    }
    try { sessionStorage.removeItem(BORRADOR); } catch { /* sin storage */ }
    nav(`/pedido/${id}?nuevo=1`, { replace: true });
  });

  const viaje = servicio === 'viaje' || servicio === 'especial';
  const lblO = viaje ? '¿Dónde te buscamos?' : servicio === 'carga' ? '¿Dónde cargamos?' : '¿Dónde buscamos?';
  const lblD = viaje ? '¿A dónde vas?' : servicio === 'carga' ? '¿Dónde descargamos?' : '¿Dónde entregamos?';

  return (
    <div className="flex min-h-full flex-col bg-app">
      <header className="sticky top-0 z-40 glass border-b border-line safe-top">
        <div className="mx-auto flex h-16 max-w-3xl items-center gap-3 px-4">
          <button onClick={atras} className="grid size-11 shrink-0 place-items-center rounded-full surface-2" aria-label="Atrás"><ArrowLeft className="size-5" /></button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-ink-3">{S ? S.nombre : 'Nuevo pedido'} · Paso {idx + 1} de {PASOS.length}</p>
            <h1 className="truncate font-display text-[17px] font-bold leading-tight">{TITULOS[paso]}</h1>
          </div>
          <Link to="/" className="hidden text-sm font-semibold text-ink-3 sm:block">Cancelar</Link>
        </div>
        <div className="h-1 w-full bg-[var(--line)]"><motion.div className="h-full gold-grad" animate={{ width: `${((idx + 1) / PASOS.length) * 100}%` }} /></div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pb-36 pt-5">
        <AnimatePresence mode="wait">
          <motion.div key={paso} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.2 }}>

            {paso === 'servicio' && (
              <div className="grid gap-3 sm:grid-cols-2">
                {Object.values(SERVICIOS).map((s) => (
                  <button key={s.id} type="button" data-servicio={s.id} onClick={() => { setServicio(s.id); setPaso('ruta'); }}
                    className={cx('flex items-start gap-4 rounded-3xl border-2 p-4 text-left transition active:scale-[.99]', servicio === s.id ? 'border-gold-500 bg-gold-500/10' : 'border-line surface')}>
                    <span className="grid size-12 shrink-0 place-items-center rounded-2xl gold-grad text-white"><s.icon className="size-6" /></span>
                    <span className="min-w-0">
                      <span className="block font-display text-[17px] font-bold">{s.nombre}</span>
                      <span className="block text-xs font-semibold text-gold-600">{s.lema}</span>
                      <span className="mt-1 block text-sm text-ink-2">{s.desc}</span>
                    </span>
                  </button>
                ))}
              </div>
            )}

            {paso === 'ruta' && (
              <div className="space-y-3">
                {gps.estado === 'buscando' && (
                  <p className="flex items-center gap-2 rounded-2xl bg-sky/10 px-3 py-2.5 text-sm font-medium" data-gps="buscando"><Loader2 className="size-4 animate-spin text-sky" />Buscando tu ubicación…</p>
                )}
                {gps.estado === 'denegado' && (
                  <div className="rounded-2xl bg-gold-500/10 px-3 py-2.5 text-sm" data-gps="denegado">
                    <p className="font-semibold">Activa tu ubicación para ubicarte en el mapa</p>
                    <p className="mt-0.5 text-ink-2">Permite la ubicación cuando el teléfono lo pregunte. Si la negaste: Ajustes del teléfono → Apps → Mandaditos → Permisos → Ubicación. También puedes buscar el sector o marcarlo en el mapa.</p>
                    <button type="button" onClick={() => ubicarme(false)} className="mt-2 font-semibold text-gold-600">Intentar de nuevo</button>
                  </div>
                )}
                {gps.estado === 'fuera' && <p className="rounded-2xl surface-2 px-3 py-2.5 text-sm text-ink-2">Tu ubicación actual está fuera del estado Amazonas: busca el punto de recogida o márcalo en el mapa.</p>}
                {gps.estado !== 'buscando' && !origen?.gps && (
                  <button type="button" onClick={() => ubicarme(false)} data-usar-gps className="flex w-full items-center justify-center gap-2 rounded-2xl border border-gold-500/40 bg-gold-500/10 py-3 text-sm font-semibold text-gold-700 dark:text-gold-400">
                    <LocateFixed className="size-4" />Usar mi ubicación actual como recogida
                  </button>
                )}
                <PuntoBtn tipo="origen" valor={origen} label={lblO} placeholder="Toca para buscar o marcar en el mapa" onClick={() => setPicker('origen')} refTxt={refO} onRef={setRefO} onFav={origen ? () => guardarFav(origen) : null} />
                <div className="flex justify-center"><span className="h-5 w-0.5 rounded bg-[var(--line)]" /></div>
                <PuntoBtn tipo="destino" valor={destino} label={lblD} placeholder={destinoOpcional ? 'Opcional · toca para elegir' : 'Toca para buscar o marcar en el mapa'} onClick={() => setPicker('destino')} refTxt={refD} onRef={setRefD} onFav={destino ? () => guardarFav(destino) : null} />
                {(origen || destino) && (
                  <div className="relative mt-4 h-60 overflow-hidden rounded-3xl border border-line sm:h-72">
                    <MapView dark={dark} interactive center={origen || destino} zoom={14}
                      pickup={origen ? { ...origen, label: 'Recogida' } : null} dropoff={destino ? { ...destino, label: 'Entrega' } : null}
                      line={ruta?.line} fit={[origen, destino].filter(Boolean)} fitPadding={{ top: 60, bottom: 40, left: 40, right: 40 }} />
                    {(ruta || rutaLoading) && (
                      <div className="absolute left-3 top-3 flex items-center gap-2 rounded-2xl glass border border-line px-3 py-2 text-sm font-semibold shadow">
                        {rutaLoading ? <Loader2 className="size-4 animate-spin" /> : <><RouteIcon className="size-4 text-gold-600" />{km(ruta.distKm)} · {mins(ruta.durMin)}</>}
                      </div>
                    )}
                  </div>
                )}
                <p className="text-center text-xs text-ink-3">Solo atendemos dentro del estado Amazonas. El precio final te lo confirma la asistente por chat.</p>
              </div>
            )}

            {paso === 'vehiculo' && S && (
              <div>
                <VehiculoCarrusel ids={S.vehiculos} value={vehiculo || S.vehiculos[0]} onSelect={setVehiculo} titulo={null} servicio={servicio} compact />
                <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {S.vehiculos.map((v) => (
                    <button key={v} type="button" data-vehiculo={v} onClick={() => setVehiculo(v)}
                      className={cx('relative flex flex-col items-center rounded-2xl border-2 p-2.5 transition', vehiculo === v ? 'border-gold-500 bg-gold-500/10' : 'border-line surface')}>
                      {vehiculo === v && <span className="absolute right-2 top-2 grid size-5 place-items-center rounded-full gold-grad text-white"><Check className="size-3" /></span>}
                      <VehiculoArt id={v} className="h-14 w-full" />
                      <span className="mt-1 text-center text-sm font-bold leading-tight">{VEHICULOS[v].corto}</span>
                    </button>
                  ))}
                </div>
                <p className="mt-4 rounded-2xl surface-2 p-3.5 text-sm text-ink-2">¿No sabes cuál elegir? Escoge el más parecido: la asistente te recomienda el ideal según lo que vas a enviar o la cantidad de personas.</p>
              </div>
            )}

            {paso === 'detalles' && S && (
              <div className="space-y-5">
                <div>
                  <Field as="textarea" label={S.pide.detalle} value={f.detalles} onChange={set('detalles')} placeholder={S.ejemplo} maxLength={2000} name="detalles" />
                  <div className="mt-2 flex items-center gap-2">
                    <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={async (e) => {
                      const file = e.target.files?.[0]; e.target.value = '';
                      if (file) try { setFoto(await compressImage(file, { max: 1280, limitKB: 420 })); } catch (er) { toast(er.message, 'bad'); }
                    }} />
                    {foto ? (
                      <div className="relative">
                        <img src={foto} alt="Foto adjunta" className="h-16 rounded-xl object-cover" />
                        <button type="button" onClick={() => setFoto('')} className="absolute -right-2 -top-2 grid size-6 place-items-center rounded-full bg-night-900 text-white" aria-label="Quitar"><X className="size-3.5" /></button>
                      </div>
                    ) : (
                      <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-2 rounded-xl surface-2 px-3 py-2 text-sm font-semibold"><ImagePlus className="size-4" />Adjuntar foto (lista, paquete…)</button>
                    )}
                  </div>
                </div>

                {S.pide.tamano && (
                  <div>
                    <p className="mb-2 text-[13px] font-medium text-ink-2">Tamaño aproximado</p>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {TAMANOS.map((t) => (
                        <button key={t.v} type="button" onClick={() => set('tamano')(t.v)} className={cx('rounded-2xl border-2 p-3 text-left', f.tamano === t.v ? 'border-gold-500 bg-gold-500/10' : 'border-line surface')}>
                          <Package className="size-5 text-gold-600" /><span className="mt-1 block text-sm font-bold">{t.t}</span><span className="block text-xs text-ink-3">{t.d}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {S.pide.pasajeros && (
                  <div className="flex items-center justify-between gap-3 rounded-2xl border border-line surface p-4">
                    <span className="flex items-center gap-2 font-semibold"><Users className="size-5 text-gold-600" />Pasajeros</span>
                    <Contador value={Number(f.pasajeros)} onChange={set('pasajeros')} max={servicio === 'especial' ? 80 : 12} />
                  </div>
                )}
                {S.pide.ayudantes && (
                  <div className="flex items-center justify-between gap-3 rounded-2xl border border-line surface p-4">
                    <span className="min-w-0"><span className="flex items-center gap-2 font-semibold"><UserRound className="size-5 text-gold-600" />Ayudantes</span><span className="block text-xs text-ink-3">Para cargar y descargar</span></span>
                    <Contador value={Number(f.ayudantes)} onChange={set('ayudantes')} min={0} max={6} />
                  </div>
                )}
                {S.pide.recibe && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="¿Quién recibe? (opcional)" icon={UserRound} value={f.recibeNombre} onChange={set('recibeNombre')} placeholder="Nombre" maxLength={60} />
                    <Field label="Teléfono de quien recibe" icon={Phone} type="tel" value={f.recibeTel} onChange={set('recibeTel')} placeholder="0416-0000000" maxLength={20} />
                  </div>
                )}
                {S.pide.compra && (
                  <Field label="¿Debemos pagar o comprar algo por ti? Monto aproximado en $ (opcional)" icon={ShoppingCart} type="number" inputMode="decimal" min="0" step="0.5" value={f.compra} onChange={set('compra')} placeholder="0" hint="Lo coordinamos con la asistente. Es aparte del costo del servicio." />
                )}

                <div>
                  <p className="mb-2 text-[13px] font-medium text-ink-2">¿Para cuándo?</p>
                  <div className="grid grid-cols-2 gap-2">
                    {[{ v: 'ahora', t: 'Lo antes posible', I: Zap }, { v: 'programado', t: 'Programar', I: CalendarClock }].map((o) => (
                      <button key={o.v} type="button" data-cuando={o.v} onClick={() => setF((x) => ({ ...x, cuando: o.v, fecha: o.v === 'programado' && !x.fecha ? localDT(new Date(Date.now() + 3600000)) : x.fecha }))}
                        className={cx('flex items-center gap-2 rounded-2xl border-2 p-3.5 text-sm font-bold', f.cuando === o.v ? 'border-gold-500 bg-gold-500/10' : 'border-line surface')}>
                        <o.I className="size-5 text-gold-600" />{o.t}
                      </button>
                    ))}
                  </div>
                  {f.cuando === 'programado' && (
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <Field label={servicio === 'especial' ? 'Salida' : 'Fecha y hora'} type="datetime-local" value={f.fecha} min={localDT(new Date())} onChange={set('fecha')} />
                      {S.pide.regreso && <Field label="Regreso (opcional)" type="datetime-local" value={f.regreso} min={f.fecha || localDT(new Date())} onChange={set('regreso')} />}
                    </div>
                  )}
                </div>

                <div>
                  <p className="mb-2 flex items-center gap-1.5 text-[13px] font-medium text-ink-2"><Wallet className="size-4" />¿En qué moneda quieres pagar?</p>
                  <div className="grid grid-cols-3 gap-2" data-monedas>
                    {LISTA_MONEDAS.map((m) => (
                      <button key={m.v} type="button" data-moneda={m.v}
                        onClick={() => { setF((x) => ({ ...x, moneda: m.v, pago: metodosDe(m.v).some((y) => y.v === x.pago) ? x.pago : metodosDe(m.v)[0].v })); try { localStorage.setItem('md-moneda', m.v); } catch { /* sin storage */ } }}
                        className={cx('flex flex-col items-center gap-0.5 rounded-2xl border-2 px-2 py-2.5 text-center', f.moneda === m.v ? 'border-gold-500 bg-gold-500/10' : 'border-line surface')}>
                        <span className="text-xl leading-none">{m.bandera}</span>
                        <span className={cx('text-[13px] font-bold leading-tight', f.moneda === m.v && 'text-gold-700 dark:text-gold-400')}>{m.corto}</span>
                      </button>
                    ))}
                  </div>
                  <p className="mt-2 text-xs text-ink-3" data-nota-moneda>
                    Te cotizamos en dólares y verás el precio en {MONEDAS[f.moneda]?.t.toLowerCase()}
                    {f.moneda === 'ves' && config.tasaBCV > 0 ? ` a tasa BCV (hoy 1 $ = Bs ${config.tasaBCV.toFixed(2).replace('.', ',')})` : ''}
                    {f.moneda === 'cop' && config.tasaCOP > 0 ? ` a la tasa del día (hoy 1 $ = ${cop(config.tasaCOP)})` : ''}.
                  </p>
                  <p className="mb-2 mt-3 text-[13px] font-medium text-ink-2">¿Cómo vas a pagar?</p>
                  <div className="flex flex-wrap gap-2">
                    {metodosDe(f.moneda).map((m) => (
                      <button key={m.v} type="button" onClick={() => set('pago')(m.v)} className={cx('rounded-full border-2 px-3.5 py-2 text-sm font-semibold', f.pago === m.v ? 'border-gold-500 bg-gold-500/10 text-gold-700 dark:text-gold-400' : 'border-line surface')}>{m.t}</button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {paso === 'resumen' && S && (
              <div className="space-y-4">
                <div className="overflow-hidden rounded-3xl border border-line surface">
                  <div className="flex items-center gap-4 navy-grad p-4 text-white">
                    <span className="grid h-16 w-24 shrink-0 place-items-center rounded-2xl bg-white/95"><VehiculoArt id={vehiculo} className="h-14 w-[88px]" /></span>
                    <span className="min-w-0">
                      <span className="block font-display text-lg font-bold">{S.nombre}</span>
                      <span className="block text-sm text-white/75">{VEHICULOS[vehiculo]?.nombre}</span>
                    </span>
                  </div>
                  <div className="divide-y divide-[var(--line)] text-sm">
                    <Fila I={MapPin} t={lblO} v={origen?.titulo} s={[origen?.sector, refO].filter(Boolean).join(' · ')} />
                    {destino && <Fila I={Flag} t={lblD} v={destino.titulo} s={[destino.sector, refD].filter(Boolean).join(' · ')} />}
                    {ruta && <Fila I={RouteIcon} t="Distancia aprox." v={`${km(ruta.distKm)} · ${mins(ruta.durMin)}`} />}
                    <Fila I={Clock} t="Cuándo" v={f.cuando === 'ahora' ? 'Lo antes posible' : fechaHora(new Date(f.fecha))} s={f.regreso ? `Regreso: ${fechaHora(new Date(f.regreso))}` : ''} />
                    {S.pide.pasajeros && <Fila I={Users} t="Pasajeros" v={String(f.pasajeros)} />}
                    {S.pide.ayudantes && Number(f.ayudantes) > 0 && <Fila I={UserRound} t="Ayudantes" v={String(f.ayudantes)} />}
                    {S.pide.tamano && <Fila I={Package} t="Tamaño" v={TAMANOS.find((t) => t.v === f.tamano)?.t} />}
                    {f.recibeNombre && <Fila I={UserRound} t="Recibe" v={f.recibeNombre} s={f.recibeTel} />}
                    {Number(f.compra) > 0 && <Fila I={ShoppingCart} t="Compra aprox." v={`$${Number(f.compra).toFixed(2)}`} />}
                    <Fila I={Wallet} t="Pago" v={`${MONEDAS[f.moneda]?.t} · ${metodoTxt(f.pago)}`} />
                    <div className="p-4"><p className="text-xs font-semibold uppercase tracking-wide text-ink-3">Detalles</p><p className="mt-1 whitespace-pre-line">{f.detalles}</p>
                      {foto && <img src={foto} alt="" className="mt-2 h-20 rounded-xl object-cover" />}</div>
                  </div>
                </div>
                <div className="flex items-start gap-3 rounded-2xl bg-sky/10 p-4 text-sm">
                  <Send className="mt-0.5 size-5 shrink-0 text-sky" />
                  <p>Al enviar, tu solicitud llega <b>al instante</b> a nuestras asistentes y se abre un <b>chat</b> contigo para confirmar el precio, la hora y los detalles. {!config.abierto && <b className="text-gold-600">Ahora estamos fuera de horario: te responderemos apenas abramos.</b>}</p>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {paso !== 'servicio' && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line glass" style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 12px)' }}>
          <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 pt-3">
            {paso === 'ruta' && ruta && <span className="hidden text-sm font-semibold text-ink-2 sm:block">{km(ruta.distKm)} · {mins(ruta.durMin)}</span>}
            {paso === 'resumen' ? (
              <Button block size="lg" icon={Send} loading={busy} onClick={enviar} data-enviar>Enviar solicitud</Button>
            ) : (
              <Button block size="lg" onClick={siguiente} data-siguiente>Continuar <ArrowRight className="size-5" /></Button>
            )}
          </div>
        </div>
      )}

      <Sheet open={!!fav} onClose={() => setFav(null)} title="Guardar en mis lugares">
        <p className="mb-3 text-sm text-ink-2">{fav?.titulo}</p>
        <Field label="Nombre" value={favNombre} onChange={(e) => setFavNombre(e.target.value)} placeholder="Casa, Trabajo, Tienda de mamá…" maxLength={40} autoFocus />
        <div className="mt-3 flex flex-wrap gap-2">{['Casa', 'Trabajo', 'Familia'].map((n) => <button key={n} type="button" onClick={() => setFavNombre(n)} className="rounded-full surface-2 px-3 py-1.5 text-sm font-semibold">{n}</button>)}</div>
        <Button block className="mt-5" icon={Star} loading={busy} onClick={confirmarFav}>Guardar</Button>
      </Sheet>

      <PlacePicker open={picker === 'origen'} titulo={lblO} valor={origen} cerca={destino} onClose={() => setPicker(null)} onPick={(p) => { setOrigen(p); setPicker(null); }} />
      <PlacePicker open={picker === 'destino'} titulo={lblD} valor={destino} cerca={origen} color="navy" onClose={() => setPicker(null)} onPick={(p) => { setDestino(p); setPicker(null); }} />
    </div>
  );
}

function Fila({ I, t, v, s }) {
  return (
    <div className="flex items-start gap-3 p-4">
      <I className="mt-0.5 size-5 shrink-0 text-gold-600" />
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold uppercase tracking-wide text-ink-3">{t}</p>
        <p className="font-semibold break-words">{v || '—'}</p>
        {s && <p className="text-xs text-ink-3 break-words">{s}</p>}
      </div>
    </div>
  );
}
