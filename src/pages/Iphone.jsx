import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { motion } from 'motion/react';
import { Download, Check, Settings, ShieldCheck, Share, PlusSquare, Copy, Compass, Smartphone, ChevronDown } from 'lucide-react';
import { Logo } from '../components/ui.jsx';

/**
 * /iphone — instalar las apps en iPhone sin App Store ni computadora (perfil "web clip" de Apple).
 * Enlaces para enviar: /iphone (clientes), /iphone?solo=panel, /iphone?solo=conductor.
 */
const APPS = [
  { id: 'mandaditos', nombre: 'Mandaditos', para: 'Para clientes: pide delivery, envíos, carga y viajes.' },
  { id: 'panel', nombre: 'Mandaditos Panel', para: 'Para la oficina: pedidos, chat, conductores.' },
  { id: 'conductor', nombre: 'Mandaditos Conductor', para: 'Para conductores: entran con su cédula.' }
];

const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
const esIOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && typeof document !== 'undefined' && 'ontouchend' in document);
const otroNavegador = /CriOS|FxiOS|EdgiOS|OPiOS|GSA\/|Instagram|FBAN|FBAV|Line\//.test(ua);

const PASOS = [
  { I: Download, t: 'Toca el botón "Instalar"', d: 'Sale un aviso: toca "Permitir". Luego "Cerrar".' },
  { I: Settings, t: 'Sal de Safari y abre la app Ajustes ⚙️', d: 'Es el engranaje gris de tu pantalla de inicio. Debajo de tu nombre, arriba del todo, aparece "Perfil descargado": tócalo.' },
  { I: ShieldCheck, t: 'Toca "Instalar" (arriba a la derecha)', d: 'Pon el código de tu iPhone y toca "Instalar" otra vez. Si dice "No verificado" es normal. Al final toca "OK".' },
  { I: Check, t: '¡Listo! Busca el ícono en tu pantalla', d: 'Ábrelo y, cuando lo pida, toca "Permitir" la ubicación para ubicarte en el mapa.' }
];

/** Dibujo de la pantalla de Ajustes del iPhone señalando dónde está "Perfil descargado". */
function AjustesDibujo() {
  const fila = 'flex items-center gap-2.5 px-3 py-2 text-[13px]';
  return (
    <div className="mt-2.5" data-ajustes-dibujo>
      <div className="overflow-hidden rounded-2xl bg-[#f2f2f7] p-2.5 ring-1 ring-slate-200">
        <p className="px-1 pb-1.5 text-[17px] font-bold text-black">Ajustes</p>
        <div className="divide-y divide-slate-200 rounded-xl bg-white">
          <div className={fila}>
            <span className="grid size-8 place-items-center rounded-full bg-slate-300 text-xs font-bold text-white">TÚ</span>
            <span className="leading-tight text-black"><b className="block">Tu nombre</b><span className="text-[11px] text-slate-500">Cuenta de Apple, iCloud y más</span></span>
          </div>
          <div className={`${fila} relative bg-[#fff4e6] ring-2 ring-[#ff8a00]`}>
            <span className="grid size-6 place-items-center rounded-md bg-slate-400 text-white"><Settings className="size-3.5" /></span>
            <b className="flex-1 text-black">Perfil descargado</b>
            <span className="rounded-full bg-[#ff8a00] px-2 py-0.5 text-[10px] font-bold text-white shadow animate-pulse">¡TOCA AQUÍ!</span>
            <span className="text-slate-400">›</span>
          </div>
        </div>
        <div className="mt-2 divide-y divide-slate-200 rounded-xl bg-white text-slate-400">
          <div className={fila}><span className="size-6 rounded-md bg-orange-300" />Modo avión</div>
          <div className={fila}><span className="size-6 rounded-md bg-sky-300" />Wi-Fi</div>
        </div>
      </div>
      <p className="mt-2 rounded-xl bg-slate-100 px-3 py-2 text-[13px] text-slate-700">
        <b>¿No aparece?</b> En Ajustes entra a <b>General</b> → baja a <b>VPN y gestión de dispositivos</b> → toca <b>Mandaditos</b>.
      </p>
    </div>
  );
}

export default function Iphone() {
  const [sp] = useSearchParams();
  const solo = APPS.find((a) => a.id === sp.get('solo'));
  const lista = solo ? [solo] : APPS;
  const [abierto, setAbierto] = useState(null);
  const [copiado, setCopiado] = useState(false);
  const copiar = async () => {
    try { await navigator.clipboard.writeText(location.href); setCopiado(true); setTimeout(() => setCopiado(false), 2500); } catch { /* sin portapapeles */ }
  };

  return (
    <div className="min-h-full navy-grad text-white">
      <main className="mx-auto w-full max-w-md px-5 pb-[max(env(safe-area-inset-bottom),28px)] pt-[max(env(safe-area-inset-top),24px)]">
        <div className="flex justify-center"><Logo full size={190} className="max-w-[60vw] drop-shadow-[0_14px_30px_rgba(255,138,0,.35)]" /></div>
        <h1 className="mt-4 text-center font-display text-[clamp(1.6rem,7vw,2rem)] font-extrabold leading-tight">
          Instala {solo ? solo.nombre : 'Mandaditos'} en tu iPhone
        </h1>
        <p className="mx-auto mt-2 max-w-xs text-center text-[15px] text-white/75">Gratis, en 1 minuto, sin App Store y sin computadora.</p>

        {!esIOS && (
          <div className="mt-5 flex gap-3 rounded-2xl bg-white/10 p-4 text-sm ring-1 ring-white/15" data-iphone="no-ios">
            <Smartphone className="size-5 shrink-0 text-gold-400" />
            <p>Esta página es para <b>iPhone</b>. Envía este enlace por WhatsApp a la persona que tiene el iPhone y que lo abra allá.
              <button type="button" onClick={copiar} className="mt-2 flex items-center gap-1.5 font-semibold text-gold-400"><Copy className="size-4" />{copiado ? '¡Enlace copiado!' : 'Copiar enlace'}</button>
            </p>
          </div>
        )}
        {esIOS && otroNavegador && (
          <div className="mt-5 flex gap-3 rounded-2xl bg-gold-500/15 p-4 text-sm ring-1 ring-gold-500/40" data-iphone="no-safari">
            <Compass className="size-5 shrink-0 text-gold-400" />
            <p><b>Ábrela en Safari</b> (la brújula azul): solo Safari puede instalar la app. Copia el enlace y pégalo en Safari.
              <button type="button" onClick={copiar} className="mt-2 flex items-center gap-1.5 font-semibold text-gold-400"><Copy className="size-4" />{copiado ? '¡Enlace copiado!' : 'Copiar enlace'}</button>
            </p>
          </div>
        )}

        <div className="mt-6 space-y-3">
          {lista.map((a, i) => (
            <motion.div key={a.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 * i }}
              className="flex items-center gap-3 rounded-3xl bg-white/[.08] p-3 ring-1 ring-white/12">
              <img src={`/iphone/${a.id}.png`} alt="" className="size-16 shrink-0 rounded-[18px] shadow-lg" />
              <div className="min-w-0 flex-1">
                <p className="font-display text-[17px] font-bold leading-tight">{a.nombre}</p>
                <p className="mt-0.5 text-xs leading-snug text-white/65">{a.para}</p>
              </div>
              <a href={`/iphone/${a.id}.mobileconfig`} data-instalar={a.id}
                className="shrink-0 rounded-2xl gold-grad px-4 py-3 text-[15px] font-bold shadow-[0_10px_26px_-10px_#ff8a00] active:scale-[.97]">Instalar</a>
            </motion.div>
          ))}
        </div>

        <section className="mt-7 rounded-3xl bg-white p-5 text-[#0b1a3f] shadow-xl">
          <h2 className="font-display text-lg font-extrabold">Así de fácil</h2>
          <ol className="mt-4 space-y-4">
            {PASOS.map(({ I, t, d }, i) => (
              <li key={t} className="flex gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-full gold-grad text-sm font-extrabold text-white">{i + 1}</span>
                <div className="pt-0.5">
                  <p className="flex items-center gap-1.5 font-semibold"><I className="size-4 shrink-0 text-[#e8780a]" />{t}</p>
                  <p className="mt-0.5 text-sm text-slate-600">{d}</p>
                  {i === 1 && <AjustesDibujo />}
                </div>
              </li>
            ))}
          </ol>
        </section>

        <div className="mt-4 space-y-2">
          {[
            { k: 'seguro', q: '¿Es seguro?', r: 'Sí. Solo agrega el ícono de la app a tu pantalla de inicio: no cambia ningún ajuste ni puede ver tus datos. Para quitarla: Ajustes → General → VPN y gestión de dispositivos → Mandaditos → Eliminar perfil.' },
            { k: 'ajustes', q: 'No me sale "Perfil descargado" en Ajustes', r: 'Vuelve a esta página en Safari y toca "Instalar" otra vez; el aviso dura 8 minutos. También está en Ajustes → General → VPN y gestión de dispositivos.' },
            { k: 'otra', q: 'Otra forma (sin perfil)', r: null }
          ].map((f) => (
            <div key={f.k} className="rounded-2xl bg-white/[.07] ring-1 ring-white/10">
              <button type="button" onClick={() => setAbierto(abierto === f.k ? null : f.k)} className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-semibold">
                {f.q}<ChevronDown className={`size-4 transition ${abierto === f.k ? 'rotate-180' : ''}`} />
              </button>
              {abierto === f.k && (
                <div className="px-4 pb-4 text-sm text-white/75">
                  {f.r || (
                    <p>En Safari abre <b>mandaditos-ve.web.app</b>, toca <Share className="inline size-4 align-[-3px] text-sky" /> <b>Compartir</b>, baja y toca
                      <PlusSquare className="mx-1 inline size-4 align-[-3px]" /><b>Agregar a pantalla de inicio</b> → <b>Agregar</b>.</p>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>

        <p className="mt-6 text-center text-xs text-white/45">Mandaditos · Puerto Ayacucho, Amazonas<br />RIF J-50890548-2</p>
      </main>
    </div>
  );
}
