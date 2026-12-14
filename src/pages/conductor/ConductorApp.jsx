import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Truck, History, UserRound, LogOut, Phone, MessageCircle, Navigation, MapPin, Flag, Clock, Package, Users, Wallet, ChevronRight,
  CheckCircle2, Sun, Moon, Bell, AlertTriangle, KeyRound, ShoppingCart, ArrowLeftRight, HandHelping, Car
} from 'lucide-react';
import { Logo, Button, Badge, Sheet, Empty, Avatar, Confirm, Field, useAction, useToast, cx } from '../../components/ui.jsx';
import { VehiculoArt } from '../../components/Vehiculos.jsx';
import { useSession } from '../../lib/session.jsx';
import { watchPedidosConductor, avanzarConductor, disponibleConductor, enviarPosicion, logout, cambiarClave } from '../../lib/api.js';
import { useGPS, metrosA, puedeFinalizar, distTxt, RADIO_FIN } from '../../lib/gps.js';
import { MONEDAS, tasas, enMoneda, equivalencias } from '../../lib/moneda.js';
import { SERVICIOS, VEHICULOS, ESTADOS, TAMANOS, LICENCIAS, metodoTxt, monedaDe, alertasConductor, VENCIMIENTOS } from '../../lib/servicios.js';
import { usd, bs, km, mins, fecha, fechaHora, hace, waLink, telLimpio } from '../../lib/format.js';
import { mapsLink, rutaLink } from '../../lib/geo.js';
import { sonidoPedido, vibrar, notificar, pedirPermisoNotif, notifPermitidas, notifDisponibles, contadorTitulo } from '../../lib/avisos.js';

const MapView = lazy(() => import('../../components/Map.jsx'));
const ACTIVOS = ['asignado', 'en_camino', 'en_curso'];
const ACCION = {
  asignado: { sig: 'en_camino', t: 'Voy en camino', d: '¿Saliste hacia el punto de recogida? El cliente recibirá el aviso.', I: Navigation },
  en_camino: { sig: 'en_curso', t: 'Ya recogí · voy en ruta', d: '¿Ya tienes el pedido o los pasajeros a bordo?', I: Package },
  en_curso: { sig: 'completado', t: 'Entregado · completar', d: '¿Entregaste y terminaste el servicio? Se guardará tu ubicación de llegada.', I: CheckCircle2 }
};

/** App del conductor: ve los servicios que le asigna el equipo y avanza su estado. */
export default function ConductorApp() {
  const s = useSession();
  const c = s.conductor;
  const [tab, setTab] = useState('servicios');
  const [lista, setLista] = useState(null);
  const [abierto, setAbierto] = useState(null);
  const vistos = useRef(null);

  useEffect(() => watchPedidosConductor(c.id, setLista), [c.id]);
  // Aviso de servicio nuevo (sonido, vibración y notificación).
  useEffect(() => {
    if (!lista) return;
    const act = lista.filter((p) => p.estado === 'asignado');
    if (vistos.current) {
      const nuevos = act.filter((p) => !vistos.current.has(p.id));
      if (nuevos.length) {
        sonidoPedido(); vibrar([200, 80, 200, 80, 200]);
        notificar('Nuevo servicio asignado', `${SERVICIOS[nuevos[0].servicio]?.nombre} · ${nuevos[0].origen?.titulo}`, { tag: `srv-${nuevos[0].id}`, url: '/conductor', forzar: true });
      }
    }
    vistos.current = new Set(act.map((p) => p.id));
  }, [lista]);
  const activos = useMemo(() => (lista || []).filter((p) => ACTIVOS.includes(p.estado)), [lista]);
  const historial = useMemo(() => (lista || []).filter((p) => !ACTIVOS.includes(p.estado)), [lista]);
  useEffect(() => contadorTitulo(activos.filter((p) => p.estado === 'asignado').length, 'Mandaditos · Conductor'), [activos]);
  // Latido de conexión cada 3 minutos para que el equipo vea quién está activo.
  useEffect(() => {
    disponibleConductor(c.id, c.disponible !== false).catch(() => {});
    const t = setInterval(() => disponibleConductor(c.id, c.disponible !== false).catch(() => {}), 180000);
    return () => clearInterval(t);
  }, [c.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const sel = (lista || []).find((p) => p.id === abierto);
  // GPS en vivo: el panel ve al conductor en el mapa y se usa para finalizar al llegar.
  const gps = useGPS({ onPos: (p) => enviarPosicion(c.id, p) });

  return (
    <div className="min-h-full bg-app pb-[calc(76px+env(safe-area-inset-bottom))] md:pb-10">
      <Cabecera c={c} tab={tab} setTab={setTab} nActivos={activos.length} />
      {gps.error && (
        <div className="mx-auto mt-3 max-w-3xl px-4" data-aviso-gps>
          <p className="flex items-start gap-2 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
            <MapPin className="mt-0.5 size-4 shrink-0 text-amber-600" />
            <span>{gps.error === 'denegado' ? <><b>Activa la ubicación</b> para esta app (en los ajustes del teléfono). La oficina te ve en el mapa y la necesitas para finalizar los servicios al llegar.</> : <><b>No encontramos tu ubicación.</b> Revisa que el GPS esté encendido.</>}</span>
          </p>
        </div>
      )}
      <main className="mx-auto max-w-3xl px-4 pt-4">
        {tab === 'servicios' && <Servicios c={c} lista={lista} activos={activos} historial={historial} onAbrir={setAbierto} />}
        {tab === 'historial' && <Historial lista={lista} historial={historial} onAbrir={setAbierto} />}
        {tab === 'perfil' && <Perfil c={c} />}
      </main>
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line glass pb-[env(safe-area-inset-bottom)] md:hidden">
        <div className="grid grid-cols-3">
          {[['servicios', 'Servicios', Truck, activos.length], ['historial', 'Historial', History], ['perfil', 'Mi ficha', UserRound]].map(([v, t, I, n]) => (
            <button key={v} type="button" onClick={() => setTab(v)} className={cx('relative flex h-16 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold', tab === v ? 'text-gold-600' : 'text-ink-3')}>
              <I className="size-[22px]" />{t}
              {!!n && <span className="absolute right-[calc(50%-22px)] top-2 grid min-w-5 place-items-center rounded-full bg-gold-500 px-1 text-[10px] font-bold text-white">{n}</span>}
            </button>
          ))}
        </div>
      </nav>
      <Detalle p={sel} c={c} gps={gps} onClose={() => setAbierto(null)} />
    </div>
  );
}

function Cabecera({ c, tab, setTab, nActivos }) {
  const { dark, setTheme } = useSession();
  const [run] = useAction();
  const disponible = c.disponible !== false;
  return (
    <header className="sticky top-0 z-40 navy-grad text-white shadow-lg safe-top">
      <div className="mx-auto flex h-16 max-w-3xl items-center gap-3 px-4">
        <Logo size={34} withText={false} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-[17px] font-bold leading-tight">{c.nombre}</p>
          <p className="truncate text-xs text-white/65">{VEHICULOS[c.vehiculo?.tipo]?.nombre} · {c.vehiculo?.placa || 'sin placa'}</p>
        </div>
        <nav className="hidden gap-1 md:flex">
          {[['servicios', `Servicios${nActivos ? ` (${nActivos})` : ''}`], ['historial', 'Historial'], ['perfil', 'Mi ficha']].map(([v, t]) => (
            <button key={v} type="button" onClick={() => setTab(v)} className={cx('rounded-full px-3 py-1.5 text-sm font-semibold', tab === v ? 'bg-white text-night-800' : 'text-white/75 hover:bg-white/10')}>{t}</button>
          ))}
        </nav>
        <button type="button" onClick={() => setTheme(dark ? 'light' : 'dark')} className="grid size-10 place-items-center rounded-full bg-white/10" aria-label="Cambiar tema">{dark ? <Sun className="size-5" /> : <Moon className="size-5" />}</button>
      </div>
      <div className="mx-auto max-w-3xl px-4 pb-3">
        <button type="button" data-disponible onClick={() => run(() => disponibleConductor(c.id, !disponible), disponible ? 'Ahora apareces como no disponible' : '¡Listo! Estás disponible')}
          className={cx('flex w-full items-center gap-3 rounded-2xl px-4 py-2.5 text-left transition', disponible ? 'bg-emerald-500/20 ring-1 ring-emerald-300/40' : 'bg-white/10 ring-1 ring-white/15')}>
          <span className={cx('relative size-3 rounded-full', disponible ? 'bg-emerald-400' : 'bg-white/40')}>{disponible && <span className="absolute inset-0 animate-ping rounded-full bg-emerald-400/70" />}</span>
          <span className="flex-1 text-sm font-semibold">{disponible ? 'Disponible para servicios' : 'No disponible'}</span>
          <span className={cx('relative h-6 w-11 rounded-full transition', disponible ? 'bg-emerald-400' : 'bg-white/25')}><span className={cx('absolute top-0.5 size-5 rounded-full bg-white shadow transition-all', disponible ? 'left-[22px]' : 'left-0.5')} /></span>
        </button>
      </div>
    </header>
  );
}

function Servicios({ c, lista, activos, historial, onAbrir }) {
  const hoy = historial.filter((p) => p.estado === 'completado' && new Date(p.completado?.toDate?.() || 0).toDateString() === new Date().toDateString());
  const al = alertasConductor(c);
  const [permiso, setPermiso] = useState(notifPermitidas());
  return (
    <div className="space-y-4">
      {al.length > 0 && (
        <div className="flex items-start gap-2 rounded-2xl bg-bad/10 p-3 text-sm text-red-700 dark:text-red-400">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" /><span>{al.map((a) => `${a.t}: ${a.estado === 'vencido' ? `venció el ${fecha(a.fecha)}` : `vence el ${fecha(a.fecha)}`}`).join(' · ')}. Renueva el documento y avísale a la oficina.</span>
        </div>
      )}
      {notifDisponibles() && !permiso && (
        <button type="button" onClick={async () => setPermiso(await pedirPermisoNotif())} className="flex w-full items-center gap-3 rounded-2xl border border-gold-500/40 bg-gold-500/10 p-3 text-left text-sm">
          <Bell className="size-5 shrink-0 text-gold-600" /><span className="flex-1"><b>Activa los avisos</b> para enterarte al instante cuando te asignen un servicio.</span><ChevronRight className="size-4 text-ink-3" />
        </button>
      )}
      <div className="grid grid-cols-3 gap-2">
        {[['Activos', activos.length], ['Hoy', hoy.length], ['Total', c.servicios || 0]].map(([t, n]) => (
          <div key={t} className="rounded-2xl border border-line surface p-3 text-center"><p className="font-display text-2xl font-extrabold">{n}</p><p className="text-xs text-ink-3">{t}</p></div>
        ))}
      </div>
      <h2 className="font-display text-xl font-bold">Servicios asignados</h2>
      {lista === null ? <div className="skeleton h-40" /> : activos.length === 0 ? (
        <Empty icon={Truck} title="Sin servicios por ahora" text={c.disponible === false ? 'Activa “Disponible” para que la oficina te asigne servicios.' : 'Cuando la oficina te asigne un servicio aparecerá aquí con sonido y aviso.'} />
      ) : (
        <div className="space-y-3">
          <AnimatePresence initial={false}>
            {activos.map((p) => <TarjetaServicio key={p.id} p={p} onAbrir={() => onAbrir(p.id)} />)}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}

function TarjetaServicio({ p, onAbrir }) {
  const e = ESTADOS[p.estado];
  const A = ACCION[p.estado];
  return (
    <motion.button layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }} type="button" onClick={onAbrir} data-servicio-conductor={p.codigo}
      className={cx('w-full overflow-hidden rounded-3xl border surface text-left shadow-sm', p.estado === 'asignado' ? 'border-gold-500/60 ring-2 ring-gold-500/20' : 'border-line')}>
      <div className="flex items-center gap-3 p-4 pb-3">
        <span className="grid h-14 w-20 shrink-0 place-items-center rounded-2xl surface-2"><VehiculoArt id={p.vehiculo} className="h-12 w-[72px]" /></span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2"><b className="truncate font-display text-lg">{SERVICIOS[p.servicio]?.nombre}</b><Badge tone={e?.tone}>{e?.t}</Badge></span>
          <span className="block text-xs text-ink-3">{p.codigo} · {p.cuando === 'programado' && p.fechaHora ? `📅 ${fechaHora(p.fechaHora)}` : 'Para ahora'}</span>
        </span>
      </div>
      <div className="space-y-1.5 px-4 text-sm">
        <p className="flex items-start gap-2"><MapPin className="mt-0.5 size-4 shrink-0 text-gold-600" /><span className="min-w-0"><b>{p.origen?.titulo}</b>{p.origen?.ref ? <span className="text-ink-3"> · {p.origen.ref}</span> : null}</span></p>
        {p.destino && <p className="flex items-start gap-2"><Flag className="mt-0.5 size-4 shrink-0 text-night-600 dark:text-night-300" /><span className="min-w-0"><b>{p.destino.titulo}</b>{p.destino.ref ? <span className="text-ink-3"> · {p.destino.ref}</span> : null}</span></p>}
      </div>
      <div className="mt-3 flex items-center gap-2 border-t border-line px-4 py-3 text-sm">
        {p.distKm ? <span className="text-ink-2">{km(p.distKm)}{p.durMin ? ` · ${mins(p.durMin)}` : ''}</span> : null}
        <span className="ml-auto inline-flex items-center gap-1 font-semibold text-gold-600">{A ? A.t : 'Ver'}<ChevronRight className="size-4" /></span>
      </div>
    </motion.button>
  );
}

function Detalle({ p, c, gps, onClose }) {
  const { dark, config } = useSession();
  const [conf, setConf] = useState(false);
  const [run] = useAction();
  if (!p) return <Sheet open={false} onClose={onClose} />;
  const A = ACCION[p.estado];
  const S = SERVICIOS[p.servicio];
  const pts = [p.origen, p.destino].filter(Boolean);
  const cobro = p.cotizacion?.monto;
  const mon = monedaDe(p);
  const tx = tasas(config, p.cotizacion);
  // Finalizar solo al llegar: se mide contra la entrega (o la recogida si no hay entrega).
  const meta = p.destino || p.origen;
  const finalizando = p.estado === 'en_curso';
  const dist = metrosA(gps?.pos, meta);
  const cerca = puedeFinalizar(gps?.pos, meta);
  const bloqueado = finalizando && !cerca;
  const datos = [
    p.tamano && [Package, 'Tamaño', TAMANOS.find((t) => t.v === p.tamano)?.t],
    p.pasajeros && [Users, 'Pasajeros', p.pasajeros],
    p.ayudantes ? [HandHelping, 'Ayudantes', p.ayudantes] : null,
    p.compraUsd && [ShoppingCart, 'Compra estimada', usd(p.compraUsd)],
    p.regreso && [ArrowLeftRight, 'Regreso', fechaHora(p.regreso)],
    p.recibe?.nombre && [UserRound, 'Recibe', `${p.recibe.nombre}${p.recibe.telefono ? ` · ${p.recibe.telefono}` : ''}`]
  ].filter(Boolean);
  const msgWa = `Hola ${p.cliente?.nombre?.split(' ')[0] || ''}, soy ${c.nombre.split(' ')[0]}, tu conductor de Mandaditos (${p.codigo}).`;

  return (
    <Sheet open={!!p} onClose={onClose} title={`${S?.nombre} · ${p.codigo}`} wide>
      <div className="overflow-hidden rounded-3xl border border-line">
        <div className="relative h-48 sm:h-64">
          <Suspense fallback={<div className="skeleton h-full" />}>
            <MapView dark={dark} center={p.origen} zoom={14} pickup={{ ...p.origen, label: 'Recogida' }} dropoff={p.destino ? { ...p.destino, label: 'Entrega' } : null}
              fit={pts} fitPadding={{ top: 70, bottom: 40, left: 40, right: 40 }} />
          </Suspense>
        </div>
        <div className="grid grid-cols-2 gap-px bg-[var(--line)]">
          <a href={p.destino ? rutaLink(p.origen, p.destino) : mapsLink(p.origen)} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-2 surface py-3 text-sm font-semibold text-gold-600"><Navigation className="size-4" />Ruta completa</a>
          <a href={mapsLink(p.estado === 'en_curso' && p.destino ? p.destino : p.origen)} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-2 surface py-3 text-sm font-semibold"><MapPin className="size-4" />{p.estado === 'en_curso' && p.destino ? 'Ir a la entrega' : 'Ir a la recogida'}</a>
        </div>
      </div>

      <div className="mt-4 space-y-3">
        <Punto icon={MapPin} tono="text-gold-600" titulo="Recogida" p={p.origen} />
        {p.destino && <Punto icon={Flag} tono="text-night-600 dark:text-night-300" titulo="Entrega" p={p.destino} />}
      </div>

      <div className="mt-4 rounded-3xl border border-line p-4">
        <p className="text-xs font-bold uppercase tracking-wide text-ink-3">Qué hay que hacer</p>
        <p className="mt-1 whitespace-pre-wrap text-[15px]">{p.detalles}</p>
        {datos.length > 0 && (
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {datos.map(([I, t, v]) => <p key={t} className="flex items-center gap-2 rounded-xl surface-2 px-3 py-2 text-sm"><I className="size-4 shrink-0 text-gold-600" /><span className="text-ink-3">{t}:</span><b className="truncate">{v}</b></p>)}
          </div>
        )}
        <div className="mt-3 flex flex-wrap gap-2 text-sm">
          <span className="inline-flex items-center gap-1.5 rounded-full surface-2 px-3 py-1"><Clock className="size-4" />{p.cuando === 'programado' && p.fechaHora ? fechaHora(p.fechaHora) : 'Para ahora'}</span>
          {p.distKm ? <span className="inline-flex items-center gap-1.5 rounded-full surface-2 px-3 py-1"><Car className="size-4" />{km(p.distKm)}{p.durMin ? ` · ${mins(p.durMin)}` : ''}</span> : null}
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-3xl border border-line p-4">
          <p className="text-xs font-bold uppercase tracking-wide text-ink-3">Cliente</p>
          <p className="mt-1 font-semibold">{p.cliente?.nombre}</p>
          {p.cliente?.telefono && (
            <div className="mt-2 flex gap-2">
              <a href={`tel:+${telLimpio(p.cliente.telefono)}`} className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl surface-2 py-2 text-sm font-semibold"><Phone className="size-4" />Llamar</a>
              <a href={waLink(p.cliente.telefono, msgWa)} target="_blank" rel="noreferrer" className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2 text-sm font-semibold text-white"><MessageCircle className="size-4" />WhatsApp</a>
            </div>
          )}
        </div>
        <div className="rounded-3xl border border-line p-4">
          <p className="text-xs font-bold uppercase tracking-wide text-ink-3">Cobro</p>
          {cobro ? <><p className="mt-1 font-display text-2xl font-extrabold text-gold-600" data-cobro={mon}>{enMoneda(cobro, mon, tx)}</p>
            {mon !== 'usd' && <p className="text-xs text-ink-3">= {usd(cobro)}{equivalencias(cobro, mon, tx).filter((x) => x.v !== 'usd').map((x) => ` · ${x.txt}`).join('')}</p>}</> : <p className="mt-1 text-sm text-ink-3">Lo indica la oficina</p>}
          <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-2"><Wallet className="size-4" />{MONEDAS[mon].t} · {metodoTxt(p.cotizacion?.metodo || p.pago)}</p>
        </div>
      </div>
      {config.whatsapp && (
        <a href={waLink(config.whatsapp, `Hola, soy ${c.nombre} (conductor). Sobre el servicio ${p.codigo}: `)} target="_blank" rel="noreferrer" className="mt-3 flex items-center justify-center gap-2 rounded-2xl border border-line py-3 text-sm font-semibold"><MessageCircle className="size-4 text-emerald-600" />Escribir a la oficina</a>
      )}

      {A ? (
        <div className="sticky bottom-0 -mx-5 mt-5 border-t border-line surface px-5 pt-3">
          {finalizando && (
            <div className={cx('mb-2 flex items-center gap-2 rounded-2xl p-3 text-sm', cerca ? 'bg-ok/10 text-emerald-700 dark:text-emerald-400' : 'surface-2 text-ink-2')} data-distancia-fin={dist ?? ''} data-meta={`${meta.lat},${meta.lng}`}>
              {cerca ? <><CheckCircle2 className="size-5 shrink-0" /><span><b>Llegaste al destino.</b> Ya puedes finalizar.</span></>
                : gps?.error === 'denegado' ? <><MapPin className="size-5 shrink-0 text-amber-600" /><span><b>Activa la ubicación</b> para poder finalizar al llegar al destino.</span></>
                : dist == null ? <><MapPin className="size-5 shrink-0 animate-pulse text-gold-600" /><span>Buscando tu ubicación…</span></>
                : <><Navigation className="size-5 shrink-0 text-gold-600" /><span>Te faltan <b>{distTxt(dist)}</b> para llegar a la {p.destino ? 'entrega' : 'dirección'}. Podrás finalizar a menos de {RADIO_FIN} m.</span></>}
            </div>
          )}
          {bloqueado ? (
            <a href={mapsLink(meta)} target="_blank" rel="noreferrer" data-ir-destino><Button block size="lg" icon={Navigation} variant="gold">Ir al destino</Button></a>
          ) : (
            <Button block size="lg" icon={A.I} variant={A.sig === 'completado' ? 'ok' : 'gold'} onClick={() => setConf(true)} data-avanzar>{A.t}</Button>
          )}
        </div>
      ) : (
        <p className="mt-5 rounded-2xl surface-2 p-3 text-center text-sm text-ink-2">Servicio {ESTADOS[p.estado]?.t?.toLowerCase()} {p.completado ? hace(p.completado) : ''}</p>
      )}
      <Confirm open={conf} onClose={() => setConf(false)} title={A?.t} text={A?.d} confirmText="Sí, confirmar" tone={A?.sig === 'completado' ? 'ok' : 'gold'}
        onConfirm={async () => {
          if (A.sig === 'completado' && !puedeFinalizar(gps?.pos, meta)) { setConf(false); return; }
          const ok = await run(() => avanzarConductor(p, c, A.sig, A.sig === 'completado' ? { ...gps.pos, dist: metrosA(gps.pos, meta) } : undefined), ESTADOS[A.sig]?.t);
          setConf(false); if (ok !== undefined && A.sig === 'completado') onClose();
        }} />
    </Sheet>
  );
}

function Punto({ icon: I, tono, titulo, p }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl surface-2 p-3">
      <I className={cx('mt-0.5 size-5 shrink-0', tono)} />
      <div className="min-w-0 flex-1">
        <p className="text-xs font-bold uppercase tracking-wide text-ink-3">{titulo}</p>
        <p className="font-semibold">{p.titulo}</p>
        {p.detalle && <p className="text-sm text-ink-2">{p.detalle}</p>}
        {p.ref && <p className="mt-1 text-sm">📍 <b>Referencia:</b> {p.ref}</p>}
      </div>
      <a href={mapsLink(p)} target="_blank" rel="noreferrer" className="grid size-10 shrink-0 place-items-center rounded-full surface" aria-label="Abrir en el mapa"><Navigation className="size-4 text-gold-600" /></a>
    </div>
  );
}

function Historial({ lista, historial, onAbrir }) {
  const comp = historial.filter((p) => p.estado === 'completado');
  const total = comp.reduce((t, p) => t + (Number(p.cotizacion?.monto) || 0), 0);
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-2xl border border-line surface p-3"><p className="font-display text-2xl font-extrabold">{comp.length}</p><p className="text-xs text-ink-3">Completados (últimos)</p></div>
        <div className="rounded-2xl border border-line surface p-3"><p className="font-display text-2xl font-extrabold text-gold-600">{usd(total)}</p><p className="text-xs text-ink-3">Facturado en esos servicios</p></div>
      </div>
      {lista === null ? <div className="skeleton h-40" /> : historial.length === 0 ? <Empty icon={History} title="Aún no tienes historial" text="Tus servicios terminados aparecerán aquí." /> : (
        <div className="divide-y divide-[var(--line)] overflow-hidden rounded-3xl border border-line surface">
          {historial.map((p) => (
            <button key={p.id} type="button" onClick={() => onAbrir(p.id)} className="flex w-full items-center gap-3 px-4 py-3 text-left">
              <span className="grid h-10 w-14 shrink-0 place-items-center rounded-xl surface-2"><VehiculoArt id={p.vehiculo} className="h-9 w-12" /></span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{p.origen?.titulo}{p.destino ? ` → ${p.destino.titulo}` : ''}</span>
                <span className="block text-xs text-ink-3">{p.codigo} · {fechaHora(p.completado || p.actualizado)}</span>
              </span>
              <span className="shrink-0 text-right">
                {p.cotizacion?.monto ? <b className="block text-sm">{usd(p.cotizacion.monto)}</b> : null}
                <Badge tone={ESTADOS[p.estado]?.tone} className="!text-[10px]">{ESTADOS[p.estado]?.t}</Badge>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Perfil({ c }) {
  const [clave, setClave] = useState(false);
  const [f, setF] = useState({ actual: '', nueva: '' });
  const [run, busy] = useAction();
  const toast = useToast();
  const v = c.vehiculo || {};
  const fila = (t, x) => x ? <div className="flex justify-between gap-3 border-b border-line py-2 text-sm last:border-0"><span className="text-ink-3">{t}</span><span className="text-right font-medium">{x}</span></div> : null;
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4 rounded-3xl navy-grad p-5 text-white">
        <Avatar name={c.nombre} src={c.foto || c.fotoMini} size={76} className="ring-4 ring-white/15" />
        <div className="min-w-0">
          <p className="font-display text-xl font-extrabold leading-tight">{c.nombre}</p>
          <p className="text-sm text-white/70">{c.cedula}</p>
          <span className="chip-label mt-2 !text-xs">Conductor Mandaditos</span>
        </div>
      </div>
      <section className="rounded-3xl border border-line surface p-4">
        <div className="mb-2 flex items-center gap-3">
          <span className="grid h-16 w-24 shrink-0 place-items-center overflow-hidden rounded-2xl surface-2">{v.foto ? <img src={v.foto} alt="" className="h-full w-full object-cover" /> : <VehiculoArt id={v.tipo} className="h-14 w-[88px]" />}</span>
          <div><p className="font-semibold">{[v.marca, v.modelo, v.anio].filter(Boolean).join(' ') || VEHICULOS[v.tipo]?.nombre}</p><p className="text-sm text-ink-3">{VEHICULOS[v.tipo]?.nombre}</p></div>
        </div>
        {fila('Placa', v.placa)}{fila('Color', v.color)}{fila('Capacidad', v.capacidad)}
      </section>
      <section className="rounded-3xl border border-line surface p-4">
        <p className="mb-1 font-semibold">Documentos</p>
        {fila('Licencia', LICENCIAS.find((l) => l.v === c.licenciaGrado)?.t)}
        {VENCIMIENTOS.map((x) => c[x.k] ? fila(`${x.t} vence`, fecha(c[x.k])) : null)}
        <p className="mt-2 text-xs text-ink-3">¿Algún dato está mal o renovaste un documento? Avísale a la oficina para actualizar tu ficha.</p>
      </section>
      <div className="grid gap-2 sm:grid-cols-2">
        <Button variant="soft" icon={KeyRound} onClick={() => setClave(true)}>Cambiar contraseña</Button>
        <Button variant="ghost" icon={LogOut} className="text-red-600" onClick={logout} data-salir>Cerrar sesión</Button>
      </div>
      <Sheet open={clave} onClose={() => setClave(false)} title="Cambiar contraseña">
        <div className="space-y-3">
          <Field label="Contraseña actual" type="password" value={f.actual} onChange={(e) => setF({ ...f, actual: e.target.value })} />
          <Field label="Contraseña nueva" type="password" minLength={6} value={f.nueva} onChange={(e) => setF({ ...f, nueva: e.target.value })} hint="Mínimo 6 caracteres" />
          <Button block loading={busy} onClick={async () => {
            if (f.nueva.length < 6) { toast('La nueva contraseña debe tener al menos 6 caracteres', 'bad'); return; }
            const ok = await run(async () => { await cambiarClave(f.actual, f.nueva); return true; }, 'Contraseña actualizada');
            if (ok) { setClave(false); setF({ actual: '', nueva: '' }); }
          }}>Guardar</Button>
        </div>
      </Sheet>
    </div>
  );
}
