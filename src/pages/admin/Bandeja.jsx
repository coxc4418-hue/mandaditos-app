import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router';
import {
  ArrowLeft, Search, Phone, MessageCircle, Info, BadgeDollarSign, Truck, XCircle, ChevronRight, MapPin, Flag, Route as RouteIcon, Clock, Users,
  Package, Wallet, UserRound, ShoppingCart, ExternalLink, Hand, CheckCircle2, Inbox, StickyNote, Lightbulb, Sparkles, Ban
} from 'lucide-react';
import Chat from '../../components/Chat.jsx';
import MapView from '../../components/Map.jsx';
import { VehiculoArt } from '../../components/Vehiculos.jsx';
import { Button, Badge, Sheet, Field, Segmented, Empty, Avatar, Stars, useAction, useToast, cx } from '../../components/ui.jsx';
import { useSession } from '../../lib/session.jsx';
import { useAdmin } from './AdminApp.jsx';
import {
  watchMensajes, enviarEquipo, leidoEquipo, tomarPedido, enviarCotizacion, asignarVehiculo, cambiarEstado, notaInterna, watchConductores, sumarServicioConductor
} from '../../lib/api.js';
import { SERVICIOS, VEHICULOS, ESTADOS, ESTADOS_ACTIVOS, SIGUIENTE, SIGUIENTE_TXT, TAMANOS, metodosDe, monedaDe, metodoTxt, precioSugerido, alertasConductor } from '../../lib/servicios.js';
import { MONEDAS, LISTA_MONEDAS, tasas, enMoneda, convertir, cop } from '../../lib/moneda.js';
import { usd, bs, km, mins, fechaHora, hace, hora, waLink, telLimpio } from '../../lib/format.js';
import { rutaLink, mapsLink } from '../../lib/geo.js';

const FILTROS = [
  { value: 'activos', label: 'Activos' },
  { value: 'atender', label: 'Por atender' },
  { value: 'todos', label: 'Todos' }
];

function ItemLista({ p, activo }) {
  const e = ESTADOS[p.estado];
  const urgente = p.estado === 'nuevo';
  return (
    <Link to={`/admin/c/${p.id}`} data-pedido={p.codigo}
      className={cx('relative flex gap-3 border-b border-line px-3 py-3 transition', activo ? 'bg-gold-500/10' : 'hover:surface-2', urgente && !activo && 'bg-gold-500/[.06]')}>
      {urgente && <span className="absolute inset-y-0 left-0 w-1 gold-grad" />}
      <span className="relative grid h-12 w-16 shrink-0 place-items-center rounded-2xl surface-2"><VehiculoArt id={p.vehiculo} className="h-10 w-14" /></span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="truncate font-semibold">{p.cliente?.nombre}</span>
          <span className="ml-auto shrink-0 text-[11px] text-ink-3">{hace(p.actualizado || p.creado).replace('hace ', '')}</span>
        </span>
        <span className="flex items-center gap-1.5 text-xs">
          <span className="truncate font-semibold text-gold-600">{SERVICIOS[p.servicio]?.nombre}</span>
          <span className="text-ink-3">· {p.codigo}</span>
        </span>
        <span className="mt-0.5 flex items-center gap-2">
          <span className={cx('min-w-0 flex-1 truncate text-sm', p.noLeidoAdmin > 0 ? 'font-semibold text-ink' : 'text-ink-3')}>{p.ultimo?.de === 'equipo' && 'Tú: '}{p.ultimo?.texto}</span>
          {p.noLeidoAdmin > 0 ? <span className="grid min-w-5 shrink-0 place-items-center rounded-full bg-bad px-1.5 text-[11px] font-bold text-white">{p.noLeidoAdmin}</span> : <Badge tone={e?.tone} className="shrink-0 !px-2 !text-[10px]">{e?.t}</Badge>}
        </span>
      </span>
    </Link>
  );
}

export default function Bandeja() {
  const { id } = useParams();
  const { pedidos } = useAdmin();
  const [filtro, setFiltro] = useState('activos');
  const [q, setQ] = useState('');
  const lista = useMemo(() => {
    const nq = q.trim().toLowerCase();
    return pedidos.filter((p) => {
      if (filtro === 'activos' && !ESTADOS_ACTIVOS.includes(p.estado)) return false;
      if (filtro === 'atender' && !(p.estado === 'nuevo' || p.noLeidoAdmin > 0 || p.estado === 'confirmado')) return false;
      if (!nq) return true;
      return [p.codigo, p.cliente?.nombre, p.cliente?.telefono, p.origen?.titulo, p.destino?.titulo, p.detalles].some((x) => x?.toLowerCase().includes(nq));
    }).sort((a, b) => (b.estado === 'nuevo') - (a.estado === 'nuevo') || (b.noLeidoAdmin > 0) - (a.noLeidoAdmin > 0));
  }, [pedidos, filtro, q]);
  const sel = pedidos.find((p) => p.id === id);

  return (
    <div className="mx-auto flex h-full max-w-[1600px]">
      <aside className={cx('flex h-full w-full shrink-0 flex-col border-line md:w-[340px] md:border-r xl:w-[380px]', id && 'hidden md:flex')}>
        <div className="space-y-2.5 border-b border-line p-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar cliente, código, teléfono…" className="field h-11 pl-10" />
          </div>
          <Segmented value={filtro} onChange={setFiltro} options={FILTROS} />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          {lista.length === 0 ? <Empty icon={Inbox} title="Sin solicitudes" text={filtro === 'todos' ? 'Aquí aparecerán las solicitudes de los clientes.' : 'Todo al día ✨'} /> : lista.map((p) => <ItemLista key={p.id} p={p} activo={p.id === id} />)}
        </div>
      </aside>
      <section className={cx('h-full min-w-0 flex-1', !id && 'hidden md:flex')}>
        {sel ? <Conversacion key={sel.id} p={sel} /> : id ? (
          <div className="grid h-full w-full place-items-center p-6 text-center text-ink-3">Este pedido no está en la lista reciente.</div>
        ) : (
          <div className="grid h-full w-full place-items-center p-8">
            <div className="max-w-sm text-center">
              <div className="mx-auto grid size-20 place-items-center rounded-3xl gold-grad text-white shadow-lg"><MessageCircle className="size-9" /></div>
              <p className="mt-5 font-display text-xl font-bold">Elige una conversación</p>
              <p className="mt-1 text-sm text-ink-3">Cada solicitud nueva aparece arriba con sonido. Ábrela para chatear con el cliente, enviar el precio, asignar el vehículo y actualizar el estado.</p>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

function Conversacion({ p }) {
  const nav = useNavigate();
  const s = useSession();
  const { config, staff } = s;
  const [msgs, setMsgs] = useState(null);
  const [detalles, setDetalles] = useState(false);
  const [cot, setCot] = useState(false);
  const [asig, setAsig] = useState(false);
  const [cancelar, setCancelar] = useState(false);
  const [run, busy] = useAction();

  useEffect(() => watchMensajes(p.id, setMsgs), [p.id]);
  useEffect(() => {
    if (!(p.noLeidoAdmin > 0)) return undefined;
    const f = () => { if (document.visibilityState === 'visible') leidoEquipo(p.id); };
    f();
    document.addEventListener('visibilitychange', f);
    return () => document.removeEventListener('visibilitychange', f);
  }, [p.noLeidoAdmin, p.id]);

  const e = ESTADOS[p.estado];
  const sig = SIGUIENTE[p.estado];
  const activo = ESTADOS_ACTIVOS.includes(p.estado);

  const acciones = (
    <div className="no-scrollbar flex items-center gap-2 overflow-x-auto">
      {!p.atendidoPor && activo && <Button size="sm" variant="soft" icon={Hand} loading={busy} onClick={() => run(() => tomarPedido(p, staff), 'Ahora atiendes este pedido')}>Tomar</Button>}
      {['nuevo', 'en_atencion', 'cotizado'].includes(p.estado) && <Button size="sm" icon={BadgeDollarSign} onClick={() => setCot(true)} data-cotizar>{p.estado === 'cotizado' ? 'Editar precio' : 'Cotizar'}</Button>}
      {p.estado === 'cotizado' && <Button size="sm" variant="soft" icon={CheckCircle2} loading={busy} onClick={() => run(() => cambiarEstado(p, staff, 'confirmado', 'Precio confirmado con el cliente. Estamos asignando el vehículo.'), 'Marcado como confirmado')}>Cliente confirmó</Button>}
      {['confirmado', 'asignado', 'en_camino'].includes(p.estado) && <Button size="sm" variant={p.estado === 'confirmado' ? 'gold' : 'soft'} icon={Truck} onClick={() => setAsig(true)} data-asignar>{p.asignado ? 'Cambiar conductor' : 'Asignar conductor'}</Button>}
      {sig && p.estado !== 'confirmado' && <Button size="sm" variant={sig === 'completado' ? 'ok' : 'dark'} icon={sig === 'completado' ? CheckCircle2 : ChevronRight} loading={busy} data-siguiente-estado
        onClick={() => run(() => cambiarEstado(p, staff, sig), `Estado: ${ESTADOS[sig].t}`)}>{SIGUIENTE_TXT[sig]}</Button>}
      {activo && <Button size="sm" variant="ghost" icon={XCircle} className="text-red-600 dark:text-red-400" onClick={() => setCancelar(true)}>Cancelar</Button>}
    </div>
  );

  return (
    <div className="flex h-full w-full">
      <div className="flex h-full min-w-0 flex-1 flex-col">
        <div className="shrink-0 border-b border-line surface safe-top md:pt-0">
          <div className="flex items-center gap-2 px-2 py-2 sm:px-3">
            <button onClick={() => nav('/admin')} className="grid size-11 shrink-0 place-items-center rounded-full surface-2 md:hidden" aria-label="Volver"><ArrowLeft className="size-5" /></button>
            <Avatar name={p.cliente?.nombre} size={42} />
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-2"><span className="truncate font-semibold">{p.cliente?.nombre}</span><Badge tone={e?.tone}>{e?.t}</Badge></p>
              <p className="truncate text-xs text-ink-3">{SERVICIOS[p.servicio]?.nombre} · {VEHICULOS[p.vehiculo]?.corto} · {p.codigo}{p.atendidoPor ? ` · atiende ${p.atendidoPor.nombre}` : ''}</p>
            </div>
            {p.cliente?.telefono && <>
              <a href={waLink(p.cliente.telefono, `Hola ${p.cliente.nombre?.split(' ')[0]}, te escribimos de Mandaditos por tu pedido ${p.codigo}.`)} target="_blank" rel="noreferrer" className="grid size-10 shrink-0 place-items-center rounded-full surface-2 text-emerald-600" aria-label="WhatsApp" title="Escribir por WhatsApp"><MessageCircle className="size-5" /></a>
              <a href={`tel:+${telLimpio(p.cliente.telefono)}`} className="hidden size-10 shrink-0 place-items-center rounded-full surface-2 sm:grid" aria-label="Llamar" title={p.cliente.telefono}><Phone className="size-5" /></a>
            </>}
            <button onClick={() => setDetalles(true)} className="grid size-10 shrink-0 place-items-center rounded-full surface-2 2xl:hidden" aria-label="Detalles" title="Detalles del pedido"><Info className="size-5" /></button>
          </div>
          <div className="border-t border-line px-2 py-2 sm:px-3">{acciones}</div>
        </div>
        <ResumenPedido p={p} onDetalles={() => setDetalles(true)} />
        <Chat className="min-h-0 flex-1 bg-app" mensajes={msgs} yo="equipo" config={config} moneda={monedaDe(p)} respuestas={config.respuestas}
          placeholder={`Escribe a ${p.cliente?.nombre?.split(' ')[0] || 'el cliente'}…`}
          onSend={({ texto, img }) => enviarEquipo(p, staff, { texto, img })} />
      </div>
      <aside className="hidden h-full w-[400px] shrink-0 overflow-y-auto border-l border-line p-4 2xl:block"><DetallesPedido p={p} /></aside>

      <Sheet open={detalles} onClose={() => setDetalles(false)} title={`Pedido ${p.codigo}`} wide><DetallesPedido p={p} /></Sheet>
      <Cotizar open={cot} onClose={() => setCot(false)} p={p} />
      <Asignar open={asig} onClose={() => setAsig(false)} p={p} />
      <Sheet open={cancelar} onClose={() => setCancelar(false)} title="Cancelar pedido">
        <CancelarForm p={p} onDone={() => setCancelar(false)} />
      </Sheet>
    </div>
  );
}

/** Franja con lo esencial del pedido, visible sobre el chat. */
function ResumenPedido({ p, onDetalles }) {
  const { config } = useSession();
  return (
    <button type="button" onClick={onDetalles} className="flex w-full shrink-0 items-center gap-3 border-b border-line bg-gold-500/[.06] px-3 py-2 text-left 2xl:hidden">
      <span className="min-w-0 flex-1 text-xs">
        <span className="flex items-center gap-1 truncate"><MapPin className="size-3.5 shrink-0 text-gold-600" /><b className="truncate">{p.origen?.titulo}</b></span>
        {p.destino && <span className="flex items-center gap-1 truncate"><Flag className="size-3.5 shrink-0 text-night-600 dark:text-night-300" /><span className="truncate">{p.destino.titulo}</span></span>}
      </span>
      <span className="shrink-0 text-right text-xs">
        {p.cotizacion ? <b className="block text-sm text-gold-600">{enMoneda(p.cotizacion.monto, monedaDe(p), tasas(config, p.cotizacion))}</b> : p.distKm ? <b className="block">{km(p.distKm)}</b> : null}
        <span className="text-ink-3">{p.cuando === 'programado' && p.fechaHora ? fechaHora(p.fechaHora) : 'Ahora'}</span>
      </span>
      <ChevronRight className="size-4 shrink-0 text-ink-3" />
    </button>
  );
}

function DetallesPedido({ p }) {
  const { config, dark } = useSession();
  const [nota, setNota] = useState(p.notaInterna || '');
  const [run] = useAction();
  const sug = precioSugerido(config, p.vehiculo, p.distKm);
  const pts = [p.origen, p.destino].filter(Boolean);
  useEffect(() => { setNota(p.notaInterna || ''); }, [p.id]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 rounded-3xl navy-grad p-4 text-white">
        <span className="grid h-16 w-24 shrink-0 place-items-center rounded-2xl bg-white/95"><VehiculoArt id={p.vehiculo} className="h-14 w-[88px]" /></span>
        <span className="min-w-0">
          <span className="block font-display text-lg font-bold leading-tight">{SERVICIOS[p.servicio]?.nombre}</span>
          <span className="block text-sm text-white/75">{VEHICULOS[p.vehiculo]?.nombre}</span>
          <span className="block text-xs text-white/50">{p.codigo} · {fechaHora(p.creado)}</span>
        </span>
      </div>

      <div className="rounded-3xl border border-line surface p-4">
        <p className="text-xs font-bold uppercase tracking-wide text-ink-3">Cliente</p>
        <p className="mt-1 font-semibold">{p.cliente?.nombre}</p>
        <p className="text-sm text-ink-2">{p.cliente?.telefono}{p.cliente?.email ? ` · ${p.cliente.email}` : ''}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {p.cliente?.telefono && <a href={waLink(p.cliente.telefono, `Hola ${p.cliente.nombre?.split(' ')[0]}, te escribimos de Mandaditos por tu pedido ${p.codigo}.`)} target="_blank" rel="noreferrer"><Button size="sm" variant="ok" icon={MessageCircle}>WhatsApp</Button></a>}
          {p.cliente?.telefono && <a href={`tel:+${telLimpio(p.cliente.telefono)}`}><Button size="sm" variant="soft" icon={Phone}>Llamar</Button></a>}
        </div>
      </div>

      {sug != null && !p.cotizacion && (
        <div className="flex items-start gap-3 rounded-2xl bg-sky/10 p-3.5 text-sm">
          <Lightbulb className="mt-0.5 size-5 shrink-0 text-sky" />
          <p>Precio de referencia según tarifas: <b>{usd(sug)}</b>{monedaDe(p) !== 'usd' && <> ({enMoneda(sug, monedaDe(p), tasas(config))})</>} por {km(p.distKm)}. <span className="text-ink-3">El cliente paga en {MONEDAS[monedaDe(p)].t.toLowerCase()}.</span></p>
        </div>
      )}
      {p.cotizacion && (
        <div className="rounded-2xl border border-gold-500/40 bg-gold-500/10 p-4">
          <p className="text-xs font-bold uppercase tracking-wide text-gold-600">Cotización</p>
          <p className="font-display text-2xl font-extrabold">{enMoneda(p.cotizacion.monto, monedaDe(p), tasas(config, p.cotizacion))} {monedaDe(p) !== 'usd' && <span className="text-sm font-semibold text-ink-3">{usd(p.cotizacion.monto)}</span>}</p>
          <p className="text-xs text-ink-3">Enviada por {p.cotizacion.por} · {fechaHora(p.cotizacion.enviada)}{p.aceptado ? ' · ✅ aceptada' : ''}</p>
        </div>
      )}
      {p.asignado && (
        <div className="rounded-2xl border border-ok/40 bg-ok/10 p-4 text-sm">
          <p className="text-xs font-bold uppercase tracking-wide text-emerald-600 dark:text-emerald-400">Conductor asignado{p.asignado.conductorId ? ' · con la app' : ' · externo'}</p>
          <p className="mt-1 font-semibold">{p.asignado.conductor}</p>
          <p className="text-ink-2">{[p.asignado.vehiculoTxt, p.asignado.color, p.asignado.placa].filter(Boolean).join(' · ')}</p>
          {p.asignado.telefono && <a href={waLink(p.asignado.telefono, `Servicio ${p.codigo}: recoger en ${p.origen?.titulo} (${p.origen?.ref || ''}) ${mapsLink(p.origen)}${p.destino ? ` → entregar en ${p.destino.titulo} (${p.destino.ref || ''}) ${mapsLink(p.destino)}` : ''}. Cliente: ${p.cliente?.nombre} ${p.cliente?.telefono}. Detalles: ${p.detalles}`)}
            target="_blank" rel="noreferrer" className="mt-2 inline-block"><Button size="sm" variant="ok" icon={MessageCircle}>Enviar ruta al conductor</Button></a>}
        </div>
      )}
      {p.calificacion && (
        <div className="rounded-2xl surface-2 p-4 text-sm"><Stars value={p.calificacion} size={18} />{p.comentario && <p className="mt-1 text-ink-2">“{p.comentario}”</p>}</div>
      )}

      <div className="overflow-hidden rounded-3xl border border-line surface">
        <div className="relative h-52">
          <MapView dark={dark} center={p.origen} zoom={14} pickup={{ ...p.origen, label: 'Recogida' }} dropoff={p.destino ? { ...p.destino, label: 'Entrega' } : null}
            fit={pts} fitPadding={{ top: 50, bottom: 30, left: 40, right: 40 }} />
        </div>
        <div className="divide-y divide-[var(--line)] text-sm">
          <Fila I={MapPin} t="Recogida" v={p.origen?.titulo} s={[p.origen?.detalle, p.origen?.ref && `Ref: ${p.origen.ref}`].filter(Boolean).join(' · ')} link={mapsLink(p.origen)} />
          {p.destino && <Fila I={Flag} t="Entrega" v={p.destino.titulo} s={[p.destino.detalle, p.destino.ref && `Ref: ${p.destino.ref}`].filter(Boolean).join(' · ')} link={mapsLink(p.destino)} />}
          {p.destino && <Fila I={RouteIcon} t="Ruta" v={p.distKm ? `${km(p.distKm)} · ${mins(p.durMin || 0)}` : '—'} link={rutaLink(p.origen, p.destino)} />}
          <Fila I={Clock} t="Cuándo" v={p.cuando === 'programado' && p.fechaHora ? fechaHora(p.fechaHora) : 'Lo antes posible'} s={p.regreso ? `Regreso: ${fechaHora(p.regreso)}` : ''} />
          {p.pasajeros && <Fila I={Users} t="Pasajeros" v={p.pasajeros} />}
          {p.ayudantes > 0 && <Fila I={UserRound} t="Ayudantes" v={p.ayudantes} />}
          {p.tamano && <Fila I={Package} t="Tamaño" v={TAMANOS.find((t) => t.v === p.tamano)?.t} />}
          {p.recibe && <Fila I={UserRound} t="Recibe" v={p.recibe.nombre || '—'} s={p.recibe.telefono} />}
          {p.compraUsd > 0 && <Fila I={ShoppingCart} t="Compra aprox." v={usd(p.compraUsd)} />}
          <Fila I={Wallet} t="Pago" v={`${MONEDAS[monedaDe(p)].bandera} ${MONEDAS[monedaDe(p)].t} · ${metodoTxt(p.cotizacion?.metodo || p.pago)}`} />
          <div className="p-4"><p className="text-[11px] font-semibold uppercase tracking-wide text-ink-3">Detalles del cliente</p><p className="mt-1 whitespace-pre-line break-words">{p.detalles}</p></div>
        </div>
      </div>

      <div className="rounded-3xl border border-line surface p-4">
        <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-ink-3"><StickyNote className="size-4" />Nota interna (solo el equipo)</p>
        <textarea value={nota} onChange={(e) => setNota(e.target.value)} onBlur={() => nota !== (p.notaInterna || '') && run(() => notaInterna(p.id, nota), 'Nota guardada')}
          placeholder="Ej.: cliente frecuente, cobrar al entregar, portón negro…" className="field min-h-20 resize-y text-sm" maxLength={1000} />
      </div>

      <div className="rounded-3xl border border-line surface p-4">
        <p className="mb-2 text-xs font-bold uppercase tracking-wide text-ink-3">Historial</p>
        <ul className="space-y-1.5 text-sm">
          {(p.historial || []).map((h, i) => (
            <li key={i} className="flex items-center gap-2"><span className="size-2 shrink-0 rounded-full gold-grad" /><b>{ESTADOS[h.e]?.t}</b><span className="truncate text-ink-3">· {hora(h.at)} {fechaHora(h.at).split(',')[0]} {h.por ? `· ${h.por}` : ''}</span></li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function Fila({ I, t, v, s, link }) {
  return (
    <div className="flex items-start gap-3 px-4 py-3">
      <I className="mt-0.5 size-[18px] shrink-0 text-gold-600" />
      <div className="min-w-0 flex-1"><p className="text-[11px] font-semibold uppercase tracking-wide text-ink-3">{t}</p><p className="font-semibold break-words">{v ?? '—'}</p>{s && <p className="text-xs text-ink-3 break-words">{s}</p>}</div>
      {link && <a href={link} target="_blank" rel="noreferrer" className="grid size-9 shrink-0 place-items-center rounded-full surface-2 text-ink-2" aria-label="Abrir en Google Maps"><ExternalLink className="size-4" /></a>}
    </div>
  );
}

function Cotizar({ open, onClose, p }) {
  const { config, staff } = useSession();
  const sug = precioSugerido(config, p.vehiculo, p.distKm);
  const base = p.cotizacion || {};
  const [f, setF] = useState({});
  const [run, busy] = useAction();
  const toast = useToast();
  useEffect(() => {
    if (open) setF({
      monto: base.monto ?? (sug ? Math.ceil(sug * 2) / 2 : ''), hora: base.hora || (p.cuando === 'programado' && p.fechaHora ? fechaHora(p.fechaHora) : 'En 20 a 30 minutos'),
      tiempo: base.tiempo || (p.durMin ? `${mins(p.durMin)} de recorrido` : ''), vehiculoTxt: base.vehiculoTxt || VEHICULOS[p.vehiculo]?.nombre,
      moneda: monedaDe(p), metodo: base.metodo || p.pago, compra: base.compra ?? (p.compraUsd || ''), notas: base.notas || ''
    });
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const monto = Number(f.monto) || 0;
  const mon = f.moneda || monedaDe(p);
  const tx = tasas(config);
  const metodos = metodosDe(mon);
  const sinTasa = convertir(monto, mon, tx) == null;
  return (
    <Sheet open={open} onClose={onClose} title="Enviar precio al cliente" wide>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Field label="Precio del servicio ($)" type="number" inputMode="decimal" min="0" step="0.5" value={f.monto ?? ''} onChange={set('monto')} name="monto"
            hint={mon === 'usd' ? 'El cliente paga en dólares' : sinTasa ? `Falta la tasa de ${MONEDAS[mon].t.toLowerCase()} en Ajustes` : `El cliente verá ${enMoneda(monto, mon, tx)} (${mon === 'ves' ? `tasa BCV ${bs(tx.ves)}` : `1 $ = ${cop(tx.cop)}`})`} />
          {sug != null && <button type="button" onClick={() => setF({ ...f, monto: Math.ceil(sug * 2) / 2 })} className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-sky/10 px-3 py-1 text-xs font-semibold text-sky"><Sparkles className="size-3.5" />Sugerido: {usd(sug)} ({km(p.distKm)})</button>}
        </div>
        <Field label="Hora de recogida / salida" value={f.hora || ''} onChange={set('hora')} placeholder="En 20 minutos / 3:00 p. m." maxLength={80} />
        <Field label="Tiempo aproximado" value={f.tiempo || ''} onChange={set('tiempo')} placeholder="15 min de recorrido" maxLength={80} />
        <Field label="Vehículo" value={f.vehiculoTxt || ''} onChange={set('vehiculoTxt')} maxLength={80} />
        <Field as="select" label="Moneda de pago" value={mon} onChange={(e) => { const m = e.target.value; setF({ ...f, moneda: m, metodo: metodosDe(m).some((x) => x.v === f.metodo) ? f.metodo : metodosDe(m)[0].v }); }}>
          {LISTA_MONEDAS.map((m) => <option key={m.v} value={m.v}>{m.t}</option>)}
        </Field>
        <Field as="select" label="Método de pago" value={metodos.some((x) => x.v === f.metodo) ? f.metodo : metodos[0].v} onChange={set('metodo')}>
          {metodos.map((m) => <option key={m.v} value={m.v}>{m.t}</option>)}
        </Field>
        {(p.servicio === 'delivery' || p.compraUsd > 0) && <Field label="Monto de la compra aprox. ($, aparte)" type="number" min="0" step="0.5" value={f.compra ?? ''} onChange={set('compra')} />}
        <Field as="textarea" className="sm:col-span-2" label="Notas para el cliente" value={f.notas || ''} onChange={set('notas')} placeholder="Incluye ida y vuelta, espera de 10 min, etc." maxLength={500} />
      </div>
      <Button block size="lg" className="mt-5" icon={BadgeDollarSign} loading={busy} data-enviar-cotizacion onClick={async () => {
        if (!(monto > 0)) { toast('Escribe el precio', 'bad'); return; }
        if (sinTasa) { toast(`Falta la tasa de ${MONEDAS[mon].t.toLowerCase()} en Ajustes`, 'bad'); return; }
        const ok = await run(async () => {
          await enviarCotizacion(p, staff, { monto: Math.round(monto * 100) / 100, tasa: config.tasaBCV || 0, tasaCOP: config.tasaCOP || 0, moneda: mon, hora: f.hora?.trim(), tiempo: f.tiempo?.trim(), vehiculoTxt: f.vehiculoTxt?.trim(), metodo: metodos.some((x) => x.v === f.metodo) ? f.metodo : metodos[0].v, compra: Number(f.compra) || 0, notas: f.notas?.trim() });
          return true;
        }, 'Precio enviado al cliente');
        if (ok) onClose();
      }}>Enviar precio {monto > 0 ? enMoneda(monto, mon, tx) : ''}</Button>
    </Sheet>
  );
}

function Asignar({ open, onClose, p }) {
  const { staff } = useSession();
  const [lista, setLista] = useState([]);
  const [q, setQ] = useState('');
  const [f, setF] = useState({});
  const [manual, setManual] = useState(false);
  const [run, busy] = useAction();
  const toast = useToast();
  useEffect(() => (open ? watchConductores(setLista) : undefined), [open]);
  useEffect(() => {
    if (!open) return;
    setF({ ...(p.asignado || {}), vehiculoTxt: p.asignado?.vehiculoTxt || VEHICULOS[p.vehiculo]?.nombre });
    setManual(!!p.asignado && !p.asignado.conductorId);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value, conductorId: null });
  const conductores = lista.filter((x) => x.activo !== false && (!q || `${x.nombre} ${x.cedula} ${x.vehiculo?.placa} ${x.vehiculo?.marca} ${x.vehiculo?.modelo}`.toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => (b.vehiculo?.tipo === p.vehiculo) - (a.vehiculo?.tipo === p.vehiculo) || (b.disponible !== false) - (a.disponible !== false));
  const elegir = (x) => {
    const v = x.vehiculo || {};
    setF({
      conductorId: x.id, conductor: x.nombre, telefono: x.telefono, foto: x.fotoMini || '',
      vehiculoTxt: [VEHICULOS[v.tipo]?.corto, v.marca, v.modelo].filter(Boolean).join(' '), placa: v.placa || '', color: v.color || '', tipo: v.tipo
    });
  };
  return (
    <Sheet open={open} onClose={onClose} title="Asignar conductor y vehículo" wide>
      {!manual ? (
        <>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nombre, cédula o placa" className="field mb-3 h-11 py-2 text-sm" />
          {conductores.length === 0 ? (
            <p className="rounded-2xl surface-2 p-4 text-sm text-ink-2">No hay conductores activos{q ? ' con esa búsqueda' : ''}. Regístralos en <b>Conductores</b> o asigna uno externo.</p>
          ) : (
            <div className="grid max-h-[46vh] gap-2 overflow-y-auto sm:grid-cols-2">
              {conductores.map((x) => {
                const v = x.vehiculo || {};
                const al = alertasConductor(x);
                return (
                  <button key={x.id} type="button" onClick={() => elegir(x)} data-elegir-conductor={x.cedula}
                    className={cx('flex items-center gap-3 rounded-2xl border-2 p-2.5 text-left', f.conductorId === x.id ? 'border-gold-500 bg-gold-500/10' : 'border-line surface')}>
                    <span className="relative shrink-0">
                      <Avatar name={x.nombre} src={x.fotoMini} size={44} />
                      <span className={cx('absolute -bottom-0.5 -right-0.5 size-3.5 rounded-full border-2 border-[var(--surface)]', x.disponible === false ? 'bg-ink-3' : 'bg-ok')} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{x.nombre}</span>
                      <span className="block truncate text-xs text-ink-3">{VEHICULOS[v.tipo]?.corto} · {[v.marca, v.modelo].filter(Boolean).join(' ')} {v.placa ? `· ${v.placa}` : ''}</span>
                      {al.length > 0 && <span className="block truncate text-[11px] font-medium text-red-600">⚠️ {al.map((a) => a.t).join(', ')}</span>}
                    </span>
                    <span className="flex shrink-0 flex-col items-end gap-1">
                      {v.tipo === p.vehiculo && <Badge tone="ok" className="!text-[10px]">Ideal</Badge>}
                      {x.disponible === false && <Badge tone="neutral" className="!text-[10px]">Ocupado</Badge>}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
          <button type="button" onClick={() => { setManual(true); setF({ vehiculoTxt: VEHICULOS[p.vehiculo]?.nombre }); }} className="mt-3 text-sm font-semibold text-gold-600">+ Asignar un conductor externo (sin cuenta)</button>
        </>
      ) : (
        <>
          <p className="mb-3 rounded-2xl surface-2 p-3 text-sm text-ink-2">Conductor externo: el cliente verá estos datos, pero el conductor no tendrá la app; tú avanzas los estados desde aquí.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Conductor" value={f.conductor || ''} onChange={set('conductor')} placeholder="Nombre y apellido" maxLength={60} name="conductor" />
            <Field label="Teléfono del conductor" type="tel" value={f.telefono || ''} onChange={set('telefono')} placeholder="0414-0000000" maxLength={20} />
            <Field label="Vehículo" value={f.vehiculoTxt || ''} onChange={set('vehiculoTxt')} placeholder="Moto Bera 150 / Autobús Encava" maxLength={80} />
            <div className="grid grid-cols-2 gap-3">
              <Field label="Placa" value={f.placa || ''} onChange={set('placa')} maxLength={15} />
              <Field label="Color" value={f.color || ''} onChange={set('color')} maxLength={20} />
            </div>
          </div>
          <button type="button" onClick={() => { setManual(false); setF({}); }} className="mt-3 text-sm font-semibold text-gold-600">← Elegir de mis conductores</button>
        </>
      )}
      <p className="mt-3 text-xs text-ink-3">El cliente verá el nombre, la foto, el vehículo, la placa y un botón para llamar al conductor.{f.conductorId ? ' El conductor recibe el servicio en su app al instante.' : ''}</p>
      <Button block size="lg" className="mt-4" icon={Truck} loading={busy} data-confirmar-asignacion onClick={async () => {
        if (!f.conductor?.trim()) { toast(manual ? 'Escribe el nombre del conductor' : 'Elige un conductor', 'bad'); return; }
        const ok = await run(async () => {
          await asignarVehiculo(p, staff, {
            conductor: f.conductor.trim(), telefono: f.telefono?.trim() || '', vehiculoTxt: f.vehiculoTxt?.trim() || '', placa: f.placa?.trim().toUpperCase() || '',
            color: f.color?.trim() || '', conductorId: f.conductorId || null, foto: f.conductorId ? f.foto || '' : '', tipo: f.tipo || p.vehiculo
          });
          if (f.conductorId && f.conductorId !== p.asignado?.conductorId) sumarServicioConductor(f.conductorId);
          return true;
        }, 'Conductor asignado');
        if (ok) onClose();
      }}>Asignar y avisar al cliente</Button>
    </Sheet>
  );
}

function CancelarForm({ p, onDone }) {
  const { staff } = useSession();
  const [motivo, setMotivo] = useState('');
  const [run, busy] = useAction();
  return (
    <>
      <p className="text-sm text-ink-2">El cliente verá el motivo en su chat.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {['No hay vehículo disponible', 'Fuera de zona de cobertura', 'El cliente no respondió', 'Solicitud duplicada'].map((m) => (
          <button key={m} type="button" onClick={() => setMotivo(m)} className={cx('rounded-full border px-3 py-1.5 text-sm', motivo === m ? 'border-gold-500 bg-gold-500/10 font-semibold' : 'border-line')}>{m}</button>
        ))}
      </div>
      <Field className="mt-3" value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Motivo" maxLength={200} />
      <Button block variant="danger" className="mt-4" icon={Ban} loading={busy} onClick={async () => {
        await run(() => cambiarEstado(p, staff, 'cancelado', `Pedido cancelado por Mandaditos${motivo ? `: ${motivo}` : '.'}`), 'Pedido cancelado');
        onDone();
      }}>Cancelar pedido</Button>
    </>
  );
}
