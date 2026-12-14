import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft, Info, MapPin, Flag, Clock, Route as RouteIcon, Users, Package, Wallet, Phone, MessageCircle, XCircle, CheckCircle2,
  Star, Copy, CreditCard, PartyPopper, ShoppingCart, UserRound, Circle, Bell
} from 'lucide-react';
import Chat, { CotizacionCard, AsignacionCard } from '../../components/Chat.jsx';
import MapView from '../../components/Map.jsx';
import { VehiculoArt } from '../../components/Vehiculos.jsx';
import { Button, Badge, Sheet, Field, Stars, FullLoader, useAction, useToast, cx } from '../../components/ui.jsx';
import { useSession } from '../../lib/session.jsx';
import {
  watchPedido, watchMensajes, enviarCliente, leidoCliente, aceptarCotizacion, pedirAjuste, cancelarCliente, calificar, watchPresencia, cambiarMonedaCliente
} from '../../lib/api.js';
import { SERVICIOS, VEHICULOS, ESTADOS, LINEA_TIEMPO, ESTADOS_CANCELABLES, TAMANOS, metodoTxt, metodosDe, monedaDe } from '../../lib/servicios.js';
import { MONEDAS, LISTA_MONEDAS, tasas, enMoneda, convertir } from '../../lib/moneda.js';
import { usd, bs, km, mins, fechaHora, toDate, waLink, telLimpio } from '../../lib/format.js';
import { sonidoMensaje, vibrar, pedirPermisoNotif, notifDisponibles, notifPermitidas } from '../../lib/avisos.js';
import { compressImage } from '../../lib/images.js';

function LineaTiempo({ p }) {
  if (p.estado === 'cancelado') {
    return <div className="flex items-center gap-2 rounded-2xl bg-bad/10 p-3 text-sm font-semibold text-red-600 dark:text-red-400"><XCircle className="size-5" />Cancelado{p.motivoCancelacion ? ` · ${p.motivoCancelacion}` : ''}</div>;
  }
  const actual = ESTADOS[p.estado]?.paso ?? 0;
  const hitos = Object.fromEntries((p.historial || []).map((h) => [h.e, h.at]));
  return (
    <ol className="relative space-y-0">
      {LINEA_TIEMPO.map((e, i) => {
        const paso = ESTADOS[e].paso;
        const hecho = paso <= actual || (e === 'nuevo');
        const ahora = e === p.estado || (p.estado === 'en_atencion' && e === 'nuevo');
        return (
          <li key={e} className="relative flex gap-3 pb-4 last:pb-0">
            {i < LINEA_TIEMPO.length - 1 && <span className={cx('absolute left-[11px] top-6 h-[calc(100%-12px)] w-0.5', paso < actual ? 'gold-grad' : 'bg-[var(--line)]')} />}
            <span className={cx('relative z-10 grid size-6 shrink-0 place-items-center rounded-full', hecho ? 'gold-grad text-white' : 'border-2 border-line surface')}>
              {hecho ? <CheckCircle2 className="size-4" /> : <Circle className="size-2 text-ink-3" />}
              {ahora && p.estado !== 'completado' && <span className="absolute inset-0 rounded-full bg-gold-500/50 animate-pulse-ring" />}
            </span>
            <div className="min-w-0 pt-0.5">
              <p className={cx('text-sm font-semibold leading-tight', !hecho && 'text-ink-3')}>{ESTADOS[e].t}</p>
              {hitos[e] && <p className="text-[11px] text-ink-3">{fechaHora(hitos[e])}</p>}
              {ahora && <p className="mt-0.5 text-xs text-ink-2">{ESTADOS[p.estado].d}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function Copiable({ label, valor }) {
  const toast = useToast();
  if (!valor) return null;
  return (
    <button type="button" onClick={() => { navigator.clipboard?.writeText(String(valor)).then(() => toast('Copiado', 'ok')).catch(() => {}); }}
      className="flex w-full items-center justify-between gap-3 rounded-xl surface-2 px-3 py-2 text-left">
      <span className="min-w-0"><span className="block text-[11px] text-ink-3">{label}</span><span className="block truncate font-semibold">{valor}</span></span>
      <Copy className="size-4 shrink-0 text-ink-3" />
    </button>
  );
}

export function DatosPago({ config, metodo }) {
  const pm = config.pagoMovil || {};
  const tr = config.transferencia || {};
  const pc = config.pagoCOP || {};
  const hayPM = pm.banco || pm.telefono;
  const hayTR = tr.banco || tr.cuenta;
  const hayPC = pc.numero;
  if (String(metodo || '').startsWith('efectivo')) {
    return <p className="rounded-2xl surface-2 p-3 text-sm text-ink-2"><CreditCard className="mr-1.5 inline size-4 align-[-3px]" />Pagas en <b>{metodoTxt(metodo).toLowerCase()}</b> directamente al conductor.</p>;
  }
  if (!hayPM && !hayTR && !hayPC && !config.otrosPagos) return null;
  return (
    <div className="rounded-2xl border border-line surface p-4">
      <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-ink-3"><CreditCard className="size-4" />Datos para pagar</p>
      {hayPC && metodo === 'nequi' && (
        <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
          <p className="col-span-full text-sm font-semibold">Pago en pesos</p>
          <Copiable label="Banco / billetera" valor={pc.banco} /><Copiable label="Número" valor={pc.numero} />
          <Copiable label="Titular" valor={pc.titular} />
        </div>
      )}
      {hayPM && metodo === 'pago_movil' && (
        <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
          <p className="col-span-full text-sm font-semibold">Pago móvil</p>
          <Copiable label="Banco" valor={pm.banco} /><Copiable label="Teléfono" valor={pm.telefono} />
          <Copiable label="RIF / Cédula" valor={pm.documento} /><Copiable label="Titular" valor={pm.titular} />
        </div>
      )}
      {hayTR && metodo === 'transferencia' && (
        <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
          <p className="col-span-full text-sm font-semibold">Transferencia</p>
          <Copiable label="Banco" valor={tr.banco} /><Copiable label="Cuenta" valor={tr.cuenta} />
          <Copiable label="RIF / Cédula" valor={tr.documento} /><Copiable label="Titular" valor={tr.titular} />
        </div>
      )}
      {config.otrosPagos && ['zelle', 'binance'].includes(metodo) && <p className="mt-2 whitespace-pre-line text-sm text-ink-2">{config.otrosPagos}</p>}
    </div>
  );
}

function Detalles({ p, config, dark, onCancelar, onMoneda }) {
  const S = SERVICIOS[p.servicio];
  const V = VEHICULOS[p.vehiculo];
  const ruta = [p.origen, p.destino].filter(Boolean);
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 rounded-3xl navy-grad p-4 text-white">
        <span className="grid h-16 w-24 shrink-0 place-items-center rounded-2xl bg-white/95"><VehiculoArt id={p.vehiculo} className="h-14 w-[88px]" /></span>
        <span className="min-w-0">
          <span className="block font-display text-lg font-bold leading-tight">{S?.nombre}</span>
          <span className="block text-sm text-white/75">{V?.nombre}</span>
          <span className="block text-xs text-white/50">{p.codigo} · {fechaHora(p.creado)}</span>
        </span>
      </div>

      {p.cotizacion && ['cotizado', 'confirmado', 'asignado', 'en_camino', 'en_curso', 'completado'].includes(p.estado) && <CotizacionCard cot={p.cotizacion} config={config} moneda={monedaDe(p)} compact />}
      {p.asignado && <AsignacionCard a={p.asignado} />}

      <div className="rounded-3xl border border-line surface p-4"><p className="mb-3 text-xs font-bold uppercase tracking-wide text-ink-3">Estado</p><LineaTiempo p={p} /></div>

      <div className="overflow-hidden rounded-3xl border border-line surface">
        <div className="relative h-48">
          <MapView dark={dark} interactive={false} center={p.origen} zoom={14} pickup={{ ...p.origen, label: 'Recogida' }} dropoff={p.destino ? { ...p.destino, label: 'Entrega' } : null}
            fit={ruta} fitPadding={{ top: 50, bottom: 30, left: 40, right: 40 }} />
        </div>
        <div className="divide-y divide-[var(--line)] text-sm">
          <Item I={MapPin} t="Recogida" v={p.origen?.titulo} s={[p.origen?.sector, p.origen?.ref].filter(Boolean).join(' · ')} />
          {p.destino && <Item I={Flag} t="Entrega" v={p.destino.titulo} s={[p.destino.sector, p.destino.ref].filter(Boolean).join(' · ')} />}
          {p.distKm > 0 && <Item I={RouteIcon} t="Distancia aprox." v={`${km(p.distKm)} · ${mins(p.durMin || 0)}`} />}
          <Item I={Clock} t="Cuándo" v={p.cuando === 'programado' && p.fechaHora ? fechaHora(p.fechaHora) : 'Lo antes posible'} s={p.regreso ? `Regreso: ${fechaHora(p.regreso)}` : ''} />
          {p.pasajeros && <Item I={Users} t="Pasajeros" v={p.pasajeros} />}
          {p.ayudantes > 0 && <Item I={UserRound} t="Ayudantes" v={p.ayudantes} />}
          {p.tamano && <Item I={Package} t="Tamaño" v={TAMANOS.find((t) => t.v === p.tamano)?.t} />}
          {p.recibe && <Item I={UserRound} t="Recibe" v={p.recibe.nombre || '—'} s={p.recibe.telefono} />}
          {p.compraUsd > 0 && <Item I={ShoppingCart} t="Compra aprox." v={usd(p.compraUsd)} />}
          <div className="flex items-start gap-3 px-4 py-3">
            <Wallet className="mt-0.5 size-[18px] shrink-0 text-gold-600" />
            <div className="min-w-0 flex-1"><p className="text-[11px] font-semibold uppercase tracking-wide text-ink-3">Pago</p><p className="font-semibold" data-pago-actual>{MONEDAS[monedaDe(p)]?.bandera} {MONEDAS[monedaDe(p)]?.t} · {metodoTxt(p.cotizacion?.metodo || p.pago)}</p></div>
            {onMoneda && !['completado', 'cancelado'].includes(p.estado) && <button type="button" onClick={onMoneda} data-cambiar-moneda className="shrink-0 rounded-full surface-2 px-3 py-1.5 text-xs font-bold text-gold-600">Cambiar</button>}
          </div>
          <div className="p-4"><p className="text-xs font-semibold uppercase tracking-wide text-ink-3">Detalles</p><p className="mt-1 whitespace-pre-line break-words">{p.detalles}</p></div>
        </div>
      </div>

      {ESTADOS_CANCELABLES.includes(p.estado) && (
        <Button variant="ghost" block icon={XCircle} className="text-red-600 dark:text-red-400" onClick={onCancelar}>Cancelar solicitud</Button>
      )}
    </div>
  );
}

function Item({ I, t, v, s }) {
  return (
    <div className="flex items-start gap-3 px-4 py-3">
      <I className="mt-0.5 size-[18px] shrink-0 text-gold-600" />
      <div className="min-w-0 flex-1"><p className="text-[11px] font-semibold uppercase tracking-wide text-ink-3">{t}</p><p className="font-semibold break-words">{v ?? '—'}</p>{s && <p className="text-xs text-ink-3 break-words">{s}</p>}</div>
    </div>
  );
}

export default function PedidoView() {
  const { id } = useParams();
  const [sp, setSp] = useSearchParams();
  const nav = useNavigate();
  const { user, profile, config, dark } = useSession();
  const toast = useToast();
  const [p, setP] = useState(undefined);
  const [msgs, setMsgs] = useState(null);
  const [verDetalles, setVerDetalles] = useState(false);
  const [cancelar, setCancelar] = useState(false);
  const [motivo, setMotivo] = useState('');
  const [ajuste, setAjuste] = useState(false);
  const [ajusteTxt, setAjusteTxt] = useState('');
  const [pago, setPago] = useState(false);
  const [pagoF, setPagoF] = useState({ ref: '', monto: '', img: '' });
  const [verMoneda, setVerMoneda] = useState(false);
  const [rate, setRate] = useState(0);
  const [comentario, setComentario] = useState('');
  const [presencia, setPresencia] = useState({});
  const [notif, setNotif] = useState(() => notifPermitidas());
  const [run, busy] = useAction();
  const nuevo = sp.get('nuevo') === '1';
  const prevN = useRef(null);
  const u = useMemo(() => ({ ...profile, uid: user.uid }), [profile, user.uid]);

  useEffect(() => watchPedido(id, setP), [id]);
  useEffect(() => watchMensajes(id, setMsgs), [id]);
  useEffect(() => watchPresencia(setPresencia), []);

  // Sonido al llegar un mensaje del equipo mientras se ve el chat
  useEffect(() => {
    if (!msgs) return;
    const n = msgs.filter((m) => m.de !== 'cliente').length;
    if (prevN.current !== null && n > prevN.current) { sonidoMensaje(); vibrar(80); }
    prevN.current = n;
  }, [msgs]);
  // Marcar leído
  useEffect(() => {
    if (!p || !(p.noLeidoCliente > 0)) return undefined;
    const f = () => { if (document.visibilityState === 'visible') leidoCliente(p.id); };
    f();
    document.addEventListener('visibilitychange', f);
    return () => document.removeEventListener('visibilitychange', f);
  }, [p?.noLeidoCliente]); // eslint-disable-line react-hooks/exhaustive-deps

  if (p === undefined) return <FullLoader text="Abriendo tu pedido…" />;
  if (!p) return (
    <div className="grid min-h-full place-items-center p-6 text-center">
      <div><p className="font-display text-xl font-bold">No encontramos este pedido</p><Link to="/pedidos" className="mt-3 inline-block font-semibold text-gold-600">Ver mis pedidos</Link></div>
    </div>
  );

  const e = ESTADOS[p.estado];
  const enLinea = (toDate(presencia.visto)?.getTime() || 0) > Date.now() - 3 * 60000;
  const cerrado = p.estado === 'cancelado' || (p.estado === 'completado' && (toDate(p.completado)?.getTime() || Date.now()) < Date.now() - 3 * 86400000);
  const ultimaCot = [...(msgs || [])].reverse().find((m) => m.tipo === 'cotizacion')?.id;
  const pagoListo = ['confirmado', 'asignado', 'en_camino', 'en_curso'].includes(p.estado) && !String(p.cotizacion?.metodo || p.pago || 'efectivo').startsWith('efectivo');
  const mon = monedaDe(p);
  const tx = tasas(config, p.cotizacion);
  const precio = p.cotizacion ? enMoneda(p.cotizacion.monto, mon, tx) : '';

  const cabecera = (
    <>
      {nuevo && (
        <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="mx-auto mb-4 max-w-md rounded-3xl gold-grad p-5 text-center text-white shadow-lg">
          <PartyPopper className="mx-auto size-8" />
          <p className="mt-2 font-display text-xl font-extrabold">¡Solicitud enviada!</p>
          <p className="mt-1 text-sm text-white/90">Tu pedido <b>{p.codigo}</b> ya llegó a nuestras asistentes. Te escribiremos aquí mismo para confirmar el precio y la hora.</p>
          <button type="button" onClick={() => setSp({}, { replace: true })} className="mt-3 text-xs font-semibold text-white/80 underline">Entendido</button>
        </motion.div>
      )}
      <div className="mx-auto mb-3 max-w-md rounded-2xl surface-2 p-3 text-center text-xs text-ink-2">
        Hola <b>{profile.nombre?.split(' ')[0]}</b> 👋 Este es tu chat con Mandaditos para el pedido <b>{p.codigo}</b>. Aquí coordinamos precio, recogida, entrega y hora.
      </div>
    </>
  );

  const extraCot = (m) => (m.id === ultimaCot && p.estado === 'cotizado') ? (
    <div className="mt-4 grid grid-cols-2 gap-2">
      <Button size="sm" variant="soft" onClick={() => setAjuste(true)}>Pedir ajuste</Button>
      <Button size="sm" variant="ok" icon={CheckCircle2} loading={busy} data-aceptar onClick={() => run(() => aceptarCotizacion(p, u), '¡Listo! Precio aceptado')}>Aceptar</Button>
    </div>
  ) : m.id === ultimaCot && ['confirmado', 'asignado', 'en_camino', 'en_curso', 'completado'].includes(p.estado) ? (
    <p className="mt-3 flex items-center gap-1.5 text-sm font-semibold text-emerald-600 dark:text-emerald-400"><CheckCircle2 className="size-4" />Aceptada</p>
  ) : null;

  return (
    <div className="flex h-[100dvh] flex-col bg-app">
      <header className="z-30 shrink-0 border-b border-line glass safe-top">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-3 sm:px-4">
          <button onClick={() => (window.history.length > 1 ? nav(-1) : nav('/pedidos'))} className="grid size-11 shrink-0 place-items-center rounded-full surface-2" aria-label="Volver"><ArrowLeft className="size-5" /></button>
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-2"><span className="truncate font-display text-[16px] font-bold">{SERVICIOS[p.servicio]?.nombre}</span><Badge tone={e?.tone}>{e?.t}</Badge></p>
            <p className="flex items-center gap-1.5 truncate text-xs text-ink-3">
              <span className={cx('size-2 shrink-0 rounded-full', enLinea ? 'bg-ok' : 'bg-ink-3/50')} />
              {enLinea ? 'Asistente en línea' : 'Te responderemos pronto'} · {p.codigo}
            </p>
          </div>
          {config.whatsapp && <a href={waLink(config.whatsapp, `Hola, escribo por mi pedido ${p.codigo}`)} target="_blank" rel="noreferrer" className="grid size-11 place-items-center rounded-full surface-2 text-emerald-600" aria-label="WhatsApp"><MessageCircle className="size-5" /></a>}
          {config.telefono && <a href={`tel:+${telLimpio(config.telefono)}`} className="hidden size-11 place-items-center rounded-full surface-2 sm:grid" aria-label="Llamar"><Phone className="size-5" /></a>}
          <button onClick={() => setVerDetalles(true)} className="grid size-11 place-items-center rounded-full surface-2 lg:hidden" aria-label="Detalles"><Info className="size-5" /></button>
        </div>
        {/* Resumen de estado en teléfonos */}
        <div className="mx-auto max-w-6xl px-3 pb-2 lg:hidden">
          <button type="button" onClick={() => setVerDetalles(true)} className="flex w-full items-center gap-2 rounded-2xl surface-2 px-3 py-2 text-left">
            <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--line)]">
              <span className="block h-full gold-grad transition-all" style={{ width: p.estado === 'cancelado' ? '100%' : `${Math.max(8, ((ESTADOS[p.estado]?.paso || 0) / 7) * 100)}%`, ...(p.estado === 'cancelado' ? { background: '#ef4444' } : {}) }} />
            </span>
            <span className="shrink-0 text-xs font-semibold text-ink-2">{e?.t}</span>
            {p.cotizacion && <span className="shrink-0 text-xs font-bold text-gold-600">{precio}</span>}
          </button>
        </div>
      </header>

      <div className="mx-auto flex min-h-0 w-full max-w-6xl flex-1 gap-4 lg:px-4 lg:py-4">
        <aside className="hidden w-[380px] shrink-0 overflow-y-auto pb-6 lg:block"><Detalles p={p} config={config} dark={dark} onCancelar={() => setCancelar(true)} onMoneda={() => setVerMoneda(true)} /></aside>
        <section className="flex min-h-0 flex-1 flex-col overflow-hidden lg:rounded-3xl lg:border lg:border-line lg:surface">
          <AnimatePresence>
            {p.estado === 'cotizado' && p.cotizacion && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="shrink-0 overflow-hidden border-b border-line bg-gold-500/10">
                <div className="flex items-center gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1"><p className="text-xs font-semibold text-ink-2">Tu precio</p><p className="font-display text-xl font-extrabold leading-tight">{precio}{mon !== 'usd' && <span className="block text-xs font-semibold text-ink-3">= {usd(p.cotizacion.monto)}</span>}</p></div>
                  <Button size="sm" variant="soft" onClick={() => setAjuste(true)}>Ajustar</Button>
                  <Button size="sm" variant="ok" loading={busy} onClick={() => run(() => aceptarCotizacion(p, u), '¡Listo! Precio aceptado')}>Aceptar</Button>
                </div>
              </motion.div>
            )}
            {pagoListo && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} className="shrink-0 overflow-hidden border-b border-line">
                <div className="flex items-center gap-3 px-4 py-2.5">
                  <CreditCard className="size-5 shrink-0 text-ok" />
                  <p className="min-w-0 flex-1 text-sm"><b>{metodoTxt(p.cotizacion?.metodo || p.pago)}</b> · ¿Ya pagaste? Repórtalo aquí.</p>
                  <Button size="sm" variant="ok" onClick={() => setPago(true)}>Reportar pago</Button>
                </div>
              </motion.div>
            )}
            {p.estado === 'completado' && !p.calificacion && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} className="shrink-0 overflow-hidden border-b border-line bg-ok/10">
                <div className="px-4 py-3 text-center">
                  <p className="text-sm font-semibold">¿Cómo te atendimos?</p>
                  <Stars value={rate} size={30} onChange={setRate} className="mt-1 justify-center" />
                  {rate > 0 && (
                    <div className="mx-auto mt-2 flex max-w-md gap-2">
                      <input value={comentario} onChange={(ev) => setComentario(ev.target.value)} maxLength={300} placeholder="Comentario (opcional)" className="field h-10 py-2 text-sm" />
                      <Button size="sm" loading={busy} onClick={() => run(() => calificar(p, rate, comentario), '¡Gracias por tu opinión!')}>Enviar</Button>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {!notif && notifDisponibles() && !cerrado && (
            <button type="button" onClick={async () => { const r = await pedirPermisoNotif(); setNotif(r === 'granted'); if (r === 'granted') toast('Te avisaremos cuando te escribamos', 'ok'); }}
              className="flex shrink-0 items-center justify-center gap-2 border-b border-line px-4 py-2 text-xs font-semibold text-sky">
              <Bell className="size-4" />Activar avisos para enterarte cuando te respondamos
            </button>
          )}

          <Chat className="flex-1" mensajes={msgs} yo="cliente" config={config} moneda={mon} renderExtra={extraCot} cabecera={cabecera}
            disabled={cerrado} disabledText={p.estado === 'cancelado' ? 'Este pedido fue cancelado. Puedes hacer uno nuevo cuando quieras.' : 'Este pedido ya finalizó. ¡Gracias por preferirnos!'}
            onSend={({ texto, img }) => enviarCliente(p, u, { texto, img })} />
        </section>
      </div>

      <Sheet open={verDetalles} onClose={() => setVerDetalles(false)} title={`Pedido ${p.codigo}`} wide>
        <Detalles p={p} config={config} dark={dark} onCancelar={() => { setVerDetalles(false); setCancelar(true); }} onMoneda={() => { setVerDetalles(false); setVerMoneda(true); }} />
        {pagoListo && <div className="mt-4"><DatosPago config={config} metodo={p.cotizacion?.metodo || p.pago} /></div>}
      </Sheet>

      <Sheet open={cancelar} onClose={() => setCancelar(false)} title="¿Cancelar la solicitud?">
        <p className="text-sm text-ink-2">Puedes cancelar mientras el vehículo no haya salido. Cuéntanos el motivo (opcional):</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {['Ya no lo necesito', 'El precio es alto', 'Lo resolví por otro medio', 'Me equivoqué de dirección'].map((m) => (
            <button key={m} type="button" onClick={() => setMotivo(m)} className={cx('rounded-full border px-3 py-1.5 text-sm', motivo === m ? 'border-gold-500 bg-gold-500/10 font-semibold' : 'border-line')}>{m}</button>
          ))}
        </div>
        <Field className="mt-3" value={motivo} onChange={(ev) => setMotivo(ev.target.value)} placeholder="Otro motivo" maxLength={200} />
        <div className="mt-5 grid grid-cols-2 gap-3">
          <Button variant="soft" onClick={() => setCancelar(false)}>Volver</Button>
          <Button variant="danger" loading={busy} onClick={async () => { await run(() => cancelarCliente(p, u, motivo.trim()), 'Solicitud cancelada'); setCancelar(false); }}>Sí, cancelar</Button>
        </div>
      </Sheet>

      <Sheet open={ajuste} onClose={() => setAjuste(false)} title="Pedir un ajuste">
        <p className="text-sm text-ink-2">Cuéntale a la asistente qué te gustaría ajustar (precio, hora, vehículo…).</p>
        <Field as="textarea" className="mt-3" value={ajusteTxt} onChange={(ev) => setAjusteTxt(ev.target.value)} placeholder="Ej.: ¿Pueden dejarlo en $4? o ¿Puede ser a las 3 p. m.?" maxLength={500} />
        <Button block className="mt-4" loading={busy} onClick={async () => {
          if (ajusteTxt.trim().length < 3) { toast('Escribe qué quieres ajustar', 'bad'); return; }
          await run(() => pedirAjuste(p, u, ajusteTxt.trim()), 'Enviado a la asistente'); setAjuste(false); setAjusteTxt('');
        }}>Enviar</Button>
      </Sheet>

      <CambiarMoneda open={verMoneda} onClose={() => setVerMoneda(false)} p={p} u={u} config={config} />

      <Sheet open={pago} onClose={() => setPago(false)} title="Reportar pago" wide>
        <DatosPago config={config} metodo={p.cotizacion?.metodo || p.pago} />
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Field label="Referencia" value={pagoF.ref} onChange={(ev) => setPagoF({ ...pagoF, ref: ev.target.value })} placeholder="Últimos 6 dígitos" maxLength={30} inputMode="numeric" />
          <Field label="Monto pagado" value={pagoF.monto} onChange={(ev) => setPagoF({ ...pagoF, monto: ev.target.value })} placeholder={precio} maxLength={30} />
        </div>
        <label className="mt-3 flex cursor-pointer items-center gap-3 rounded-2xl border border-dashed border-line p-3 text-sm">
          <input type="file" accept="image/*" className="hidden" onChange={async (ev) => { const fl = ev.target.files?.[0]; ev.target.value = ''; if (fl) try { setPagoF({ ...pagoF, img: await compressImage(fl, { max: 1280, limitKB: 420 }) }); } catch (er) { toast(er.message, 'bad'); } }} />
          {pagoF.img ? <img src={pagoF.img} alt="Comprobante" className="h-16 rounded-lg object-cover" /> : <CreditCard className="size-6 text-ink-3" />}
          <span className="font-semibold">{pagoF.img ? 'Cambiar captura' : 'Adjuntar captura del pago (opcional)'}</span>
        </label>
        <Button block className="mt-4" variant="ok" loading={busy} onClick={async () => {
          if (!pagoF.ref.trim() && !pagoF.img) { toast('Escribe la referencia o adjunta la captura', 'bad'); return; }
          const texto = [`Referencia: ${pagoF.ref.trim() || '—'}`, pagoF.monto.trim() && `Monto: ${pagoF.monto.trim()}`, `Método: ${metodoTxt(p.cotizacion?.metodo || p.pago)}`].filter(Boolean).join('\n');
          await run(() => enviarCliente(p, u, { tipo: 'pago', texto, img: pagoF.img }), 'Pago reportado. La asistente lo verificará.');
          setPago(false); setPagoF({ ref: '', monto: '', img: '' });
        }}>Enviar comprobante</Button>
      </Sheet>
    </div>
  );
}

/** El cliente cambia la moneda (y el método) con la que va a pagar; el precio se convierte solo. */
function CambiarMoneda({ open, onClose, p, u, config }) {
  const [m, setM] = useState(monedaDe(p));
  const [pg, setPg] = useState(p.cotizacion?.metodo || p.pago);
  const [run, busy] = useAction();
  useEffect(() => { if (open) { setM(monedaDe(p)); setPg(p.cotizacion?.metodo || p.pago); } }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const t = tasas(config, p.cotizacion);
  const metodos = metodosDe(m);
  const pago = metodos.some((x) => x.v === pg) ? pg : metodos[0].v;
  const sinTasa = (m === 'cop' && !(t.cop > 0)) || (m === 'ves' && !(t.ves > 0));
  return (
    <Sheet open={open} onClose={onClose} title="¿En qué moneda pagas?">
      <div className="grid gap-2">
        {LISTA_MONEDAS.map((x) => (
          <button key={x.v} type="button" onClick={() => setM(x.v)} data-elegir-moneda={x.v}
            className={cx('flex items-center gap-3 rounded-2xl border-2 p-3 text-left', m === x.v ? 'border-gold-500 bg-gold-500/10' : 'border-line')}>
            <span className="text-2xl">{x.bandera}</span>
            <span className="min-w-0 flex-1"><b className="block">{x.t}</b>
              {p.cotizacion && <span className="text-sm text-ink-2">{convertir(p.cotizacion.monto, x.v, t) == null ? 'Tasa no disponible' : enMoneda(p.cotizacion.monto, x.v, t)}</span>}</span>
            {m === x.v && <CheckCircle2 className="size-5 text-gold-600" />}
          </button>
        ))}
      </div>
      <p className="mb-2 mt-4 text-sm font-semibold">¿Cómo vas a pagar?</p>
      <div className="flex flex-wrap gap-2">
        {metodos.map((x) => (
          <button key={x.v} type="button" onClick={() => setPg(x.v)} className={cx('rounded-full border-2 px-3.5 py-2 text-sm font-semibold', pago === x.v ? 'border-gold-500 bg-gold-500/10 text-gold-700 dark:text-gold-400' : 'border-line')}>{x.t}</button>
        ))}
      </div>
      <Button block className="mt-5" loading={busy} data-guardar-moneda disabled={sinTasa}
        onClick={async () => { const ok = await run(() => cambiarMonedaCliente(p, u, m, pago), 'Moneda de pago actualizada'); if (ok) onClose(); }}>
        Pagar en {MONEDAS[m].t.toLowerCase()}
      </Button>
    </Sheet>
  );
}
