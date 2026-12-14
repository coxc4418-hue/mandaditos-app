import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Send, ImagePlus, Check, CheckCheck, Clock, Loader2, Truck, BadgeDollarSign, Info, X, Phone, Zap } from 'lucide-react';
import { cx, useToast } from './ui.jsx';
import { compressImage } from '../lib/images.js';
import { usd, bs, hora, fecha, toDate, telLimpio } from '../lib/format.js';
import { metodoTxt } from '../lib/servicios.js';
import { MONEDAS, tasas, enMoneda, equivalencias, cop } from '../lib/moneda.js';

function diaTxt(d) {
  const hoy = new Date();
  const ayer = new Date(Date.now() - 86400000);
  if (d.toDateString() === hoy.toDateString()) return 'Hoy';
  if (d.toDateString() === ayer.toDateString()) return 'Ayer';
  return fecha(d, { weekday: 'long', day: 'numeric', month: 'long' });
}

/** Tarjeta con la cotización enviada por la asistente. */
/** moneda: la que eligió el cliente (usd | cop | ves). config: para las tasas del día si la cotización no las trae. */
export function CotizacionCard({ cot, config, moneda = 'usd', children, compact }) {
  if (!cot) return null;
  const t = tasas(config, cot);
  const eq = equivalencias(cot.monto, moneda, t);
  return (
    <div className={cx('overflow-hidden rounded-2xl border border-gold-500/40 bg-gradient-to-br from-gold-500/10 to-transparent', compact ? 'p-3' : 'p-4')}>
      <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-gold-600"><BadgeDollarSign className="size-4" />Cotización</p>
      <p className="mt-1 font-display text-3xl font-extrabold tracking-tight" data-precio-moneda={moneda}>{enMoneda(cot.monto, moneda, t)}</p>
      <p className="text-xs font-semibold text-gold-700 dark:text-gold-400">Pagas en {MONEDAS[moneda]?.t.toLowerCase()}</p>
      {eq.length > 0 && <p className="mt-0.5 text-sm text-ink-2">Equivale a {eq.map((x) => x.txt).join(' · ')}</p>}
      <p className="text-[11px] text-ink-3">{[t.ves > 0 && `Tasa BCV ${bs(t.ves)}`, t.cop > 0 && `1 $ = ${cop(t.cop)}`].filter(Boolean).join(' · ')}</p>
      <dl className="mt-3 grid gap-1.5 text-sm">
        {cot.hora && <div className="flex gap-2"><dt className="w-24 shrink-0 text-ink-3">Hora</dt><dd className="min-w-0 font-medium">{cot.hora}</dd></div>}
        {cot.tiempo && <div className="flex gap-2"><dt className="w-24 shrink-0 text-ink-3">Tiempo aprox.</dt><dd className="min-w-0 font-medium">{cot.tiempo}</dd></div>}
        {cot.vehiculoTxt && <div className="flex gap-2"><dt className="w-24 shrink-0 text-ink-3">Vehículo</dt><dd className="min-w-0 font-medium">{cot.vehiculoTxt}</dd></div>}
        {cot.metodo && <div className="flex gap-2"><dt className="w-24 shrink-0 text-ink-3">Pago</dt><dd className="min-w-0 font-medium">{metodoTxt(cot.metodo)}</dd></div>}
        {cot.compra > 0 && <div className="flex gap-2"><dt className="w-24 shrink-0 text-ink-3">Compra aprox.</dt><dd className="min-w-0 font-medium">{enMoneda(cot.compra, moneda, t)} <span className="text-ink-3">(aparte)</span></dd></div>}
        {cot.notas && <div className="flex gap-2"><dt className="w-24 shrink-0 text-ink-3">Notas</dt><dd className="min-w-0 whitespace-pre-line">{cot.notas}</dd></div>}
      </dl>
      {children}
    </div>
  );
}

export function AsignacionCard({ a }) {
  if (!a) return null;
  return (
    <div className="rounded-2xl border border-ok/40 bg-ok/10 p-4">
      <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-emerald-600 dark:text-emerald-400"><Truck className="size-4" />Vehículo asignado</p>
      <div className="mt-2 flex items-center gap-3">
        {a.foto && <img src={a.foto} alt="" className="size-14 shrink-0 rounded-full object-cover ring-2 ring-ok/40" />}
        <div className="min-w-0">
          <p className="font-display text-lg font-bold leading-tight">{a.conductor || 'Conductor de Mandaditos'}</p>
          <p className="text-sm text-ink-2">{[a.vehiculoTxt, a.color].filter(Boolean).join(' · ')}</p>
          {a.placa && <p className="mt-1 inline-block rounded-md border border-line bg-[var(--surface)] px-2 py-0.5 font-mono text-xs font-bold tracking-wider">{a.placa}</p>}
        </div>
      </div>
      {a.telefono && (
        <a href={`tel:+${telLimpio(a.telefono)}`} className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-ok px-3 py-2 text-sm font-semibold text-white"><Phone className="size-4" />Llamar al conductor</a>
      )}
    </div>
  );
}

function Burbuja({ m, mia, config, moneda, renderExtra, onImg }) {
  if (m.de === 'sistema') {
    return (
      <div className="my-2 flex justify-center px-6">
        <p className="flex max-w-md items-start gap-1.5 rounded-2xl surface-2 px-3.5 py-2 text-center text-xs text-ink-2"><Info className="mt-px size-3.5 shrink-0 text-gold-600" /><span>{m.texto}</span></p>
      </div>
    );
  }
  if (m.tipo === 'evento') {
    return (
      <div className="my-2 flex justify-center px-6">
        <p className="max-w-md rounded-2xl bg-sky/10 px-3.5 py-2 text-center text-xs font-medium text-ink-2"><b>{m.autor}</b> · {m.texto}</p>
      </div>
    );
  }
  const t = toDate(m.creado) || new Date();
  const especial = m.tipo === 'cotizacion' || m.tipo === 'asignacion';
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.18 }}
      className={cx('flex px-1 py-0.5', mia ? 'justify-end' : 'justify-start')}>
      <div className={cx('max-w-[88%] sm:max-w-[75%]', especial && 'w-[88%] sm:w-[400px]')}>
        {!mia && m.autor && <p className="mb-0.5 ml-2 text-[11px] font-semibold text-ink-3">{m.autor}</p>}
        {m.tipo === 'cotizacion' ? (
          <CotizacionCard cot={m.cotizacion} config={config} moneda={moneda}>{renderExtra?.(m)}</CotizacionCard>
        ) : m.tipo === 'asignacion' ? (
          <AsignacionCard a={m.asignado} />
        ) : (
          <div className={cx('rounded-[20px] px-3.5 py-2.5 text-[15px] leading-snug shadow-sm',
            mia ? 'rounded-br-md gold-grad text-white' : 'rounded-bl-md surface border border-line',
            m.tipo === 'pago' && !mia && 'border-ok/50')}>
            {m.tipo === 'pago' && <p className={cx('mb-1 text-xs font-bold uppercase tracking-wide', mia ? 'text-white/90' : 'text-emerald-600')}>💳 Pago reportado</p>}
            {m.img && (
              <button type="button" onClick={() => onImg(m.img)} className="mb-1.5 block overflow-hidden rounded-xl">
                <img src={m.img} alt="Foto enviada" className="max-h-64 w-auto max-w-full object-cover" loading="lazy" />
              </button>
            )}
            {m.texto && <p className="whitespace-pre-line break-words">{m.texto}</p>}
          </div>
        )}
        <p className={cx('mt-0.5 flex items-center gap-1 text-[10.5px] text-ink-3', mia ? 'mr-2 justify-end' : 'ml-2')}>
          {hora(t)}
          {mia && (m.pendiente ? <Clock className="size-3" /> : <CheckCheck className="size-3.5 text-sky" />)}
        </p>
      </div>
    </motion.div>
  );
}

/**
 * Chat en vivo de un pedido.
 * yo: 'cliente' | 'equipo'. onSend({ texto, img }) envía. respuestas: atajos de texto (equipo).
 */
export default function Chat({ mensajes, yo, onSend, config, moneda, renderExtra, respuestas, disabled, disabledText, placeholder = 'Escribe un mensaje…', cabecera, className }) {
  const [texto, setTexto] = useState('');
  const [img, setImg] = useState('');
  const [busy, setBusy] = useState(false);
  const [zoom, setZoom] = useState(null);
  const [atajos, setAtajos] = useState(false);
  const toast = useToast();
  const lista = useRef(null);
  const fileRef = useRef(null);
  const taRef = useRef(null);
  const pegado = useRef(true);

  useLayoutEffect(() => {
    const el = lista.current;
    if (el && pegado.current) el.scrollTop = el.scrollHeight;
  }, [mensajes?.length]);

  useEffect(() => {
    const ta = taRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = `${Math.min(ta.scrollHeight, 140)}px`;
  }, [texto]);

  const enviar = async (t = texto) => {
    const limpio = t.trim();
    if ((!limpio && !img) || busy) return;
    setBusy(true);
    try {
      await onSend({ texto: limpio, img });
      setTexto(''); setImg(''); pegado.current = true;
      requestAnimationFrame(() => { const el = lista.current; if (el) el.scrollTop = el.scrollHeight; });
    } catch (e) {
      toast(e.message || 'No se pudo enviar', 'bad');
    } finally {
      setBusy(false);
    }
  };

  const foto = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    try { setImg(await compressImage(f, { max: 1280, limitKB: 420 })); } catch (er) { toast(er.message, 'bad'); }
  };

  let diaPrevio = '';
  return (
    <div className={cx('flex min-h-0 flex-col', className)}>
      <div ref={lista} onScroll={(e) => { const el = e.currentTarget; pegado.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80; }}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 py-3 sm:px-4">
        {cabecera}
        {!mensajes ? (
          <div className="grid place-items-center py-16"><Loader2 className="size-6 animate-spin text-gold-500" /></div>
        ) : mensajes.map((m) => {
          const d = toDate(m.creado) || new Date();
          const dia = diaTxt(d);
          const sep = dia !== diaPrevio;
          diaPrevio = dia;
          return (
            <Fragment key={m.id}>
              {sep && <div className="my-3 flex justify-center"><span className="rounded-full surface-2 px-3 py-1 text-[11px] font-semibold capitalize text-ink-3">{dia}</span></div>}
              <Burbuja m={m} mia={m.de === yo} config={config} moneda={moneda} renderExtra={renderExtra} onImg={setZoom} />
            </Fragment>
          );
        })}
      </div>

      {disabled ? (
        <div className="border-t border-line surface px-4 py-3 text-center text-sm text-ink-3 safe-bottom">{disabledText || 'Este chat está cerrado.'}</div>
      ) : (
        <div className="border-t border-line surface px-2 pt-2 safe-bottom sm:px-3">
          {respuestas?.length > 0 && atajos && (
            <div className="no-scrollbar mb-2 flex gap-2 overflow-x-auto pb-1">
              {respuestas.map((r) => (
                <button key={r} type="button" onClick={() => { setTexto(r); setAtajos(false); taRef.current?.focus(); }}
                  className="max-w-[260px] shrink-0 truncate rounded-full border border-line surface-2 px-3 py-1.5 text-xs font-medium">{r}</button>
              ))}
            </div>
          )}
          {img && (
            <div className="relative mb-2 inline-block">
              <img src={img} alt="Foto a enviar" className="h-20 rounded-xl object-cover" />
              <button type="button" onClick={() => setImg('')} className="absolute -right-2 -top-2 grid size-6 place-items-center rounded-full bg-night-900 text-white" aria-label="Quitar foto"><X className="size-3.5" /></button>
            </div>
          )}
          <div className="flex items-end gap-1.5 pb-2">
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={foto} />
            <button type="button" onClick={() => fileRef.current?.click()} className="grid size-11 shrink-0 place-items-center rounded-full text-ink-2 hover:surface-2" aria-label="Enviar foto"><ImagePlus className="size-5" /></button>
            {respuestas?.length > 0 && (
              <button type="button" onClick={() => setAtajos(!atajos)} className={cx('grid size-11 shrink-0 place-items-center rounded-full', atajos ? 'bg-gold-500/15 text-gold-600' : 'text-ink-2 hover:surface-2')} aria-label="Respuestas rápidas"><Zap className="size-5" /></button>
            )}
            <textarea ref={taRef} rows={1} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder={placeholder}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !('ontouchstart' in window)) { e.preventDefault(); enviar(); } }}
              className="field max-h-36 min-h-11 flex-1 resize-none rounded-[22px] py-2.5" />
            <button type="button" onClick={() => enviar()} disabled={busy || (!texto.trim() && !img)} aria-label="Enviar"
              className="grid size-11 shrink-0 place-items-center rounded-full gold-grad text-white shadow-md transition active:scale-95 disabled:opacity-40">
              {busy ? <Loader2 className="size-5 animate-spin" /> : <Send className="size-5" />}
            </button>
          </div>
        </div>
      )}

      {zoom && (
        <div className="fixed inset-0 z-[2500] grid place-items-center bg-black/90 p-4" onClick={() => setZoom(null)}>
          <img src={zoom} alt="Foto" className="max-h-full max-w-full rounded-xl" />
          <button className="absolute right-4 top-4 grid size-11 place-items-center rounded-full bg-white/15 text-white safe-top" aria-label="Cerrar"><X className="size-5" /></button>
        </div>
      )}
    </div>
  );
}

export { Check };
