import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import { ShoppingBag, Package, Truck, Bus, ChevronRight } from 'lucide-react';
import { Logo } from '../components/ui.jsx';
import { VehiculoArt } from '../components/Vehiculos.jsx';
import { VEHICULOS } from '../lib/servicios.js';

const ROTA = ['moto', 'moto_carga', 'camioneta', 'camion', 'autobus'];
const PUNTOS = [
  { I: ShoppingBag, t: 'Compras y delivery' },
  { I: Package, t: 'Envíos y encomiendas' },
  { I: Truck, t: 'Carga y fletes' },
  { I: Bus, t: 'Viajes especiales' }
];

/**
 * Bienvenida de la APK de clientes: pantalla propia de app (no la portada del sitio web)
 * que lleva directo a iniciar sesión o crear la cuenta.
 */
export default function AppBienvenida() {
  const [i, setI] = useState(0);
  useEffect(() => { const t = setInterval(() => setI((x) => (x + 1) % ROTA.length), 2400); return () => clearInterval(t); }, []);
  const v = VEHICULOS[ROTA[i]];

  return (
    <div className="relative flex min-h-full flex-col overflow-hidden navy-grad text-white">
      <div className="pointer-events-none absolute -left-24 top-24 size-80 rounded-full bg-gold-500/30 blur-3xl" />
      <div className="pointer-events-none absolute -right-28 top-1/2 size-96 rounded-full bg-sky/25 blur-3xl" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/40 to-transparent" />

      <main className="relative mx-auto flex w-full max-w-md flex-1 flex-col px-6 pb-[max(env(safe-area-inset-bottom),20px)] pt-[max(env(safe-area-inset-top),28px)] [@media(max-height:760px)]:pt-[max(env(safe-area-inset-top),14px)]">
        <motion.div initial={{ opacity: 0, scale: 0.8, y: -10 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ type: 'spring', damping: 14, stiffness: 120 }}
          className="mx-auto">
          <motion.div animate={{ y: [0, -6, 0] }} transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}>
            <Logo full size={250} className="max-w-[min(72vw,30vh)] drop-shadow-[0_18px_40px_rgba(255,138,0,.35)]" />
          </motion.div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} className="mt-5 text-center [@media(max-height:760px)]:mt-2">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-gold-400">Bienvenido a</p>
          <h1 className="mt-1 font-display text-[clamp(2rem,9vw,2.6rem)] font-extrabold leading-none tracking-tight [@media(max-height:660px)]:text-[1.8rem]">Mandaditos</h1>
          <p className="mx-auto mt-3 max-w-xs text-[15px] text-white/75 [@media(max-height:760px)]:mt-2 [@media(max-height:760px)]:text-sm [@media(max-height:600px)]:hidden">¡Tus mandados en buenas manos! Pide en segundos y te atendemos por chat en Puerto Ayacucho y todo Amazonas.</p>
        </motion.div>

        {/* Vehículos que pasan, como en un video */}
        <div className="relative mx-auto mt-6 h-32 w-full max-w-xs [@media(max-height:760px)]:mt-3 [@media(max-height:760px)]:h-24">
          <div className="absolute inset-x-6 bottom-3 h-3 rounded-full bg-black/40 blur-md" />
          <AnimatePresence mode="wait">
            <motion.div key={v.id} initial={{ x: 120, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -120, opacity: 0 }}
              transition={{ type: 'spring', damping: 20, stiffness: 160 }} className="absolute inset-0 flex flex-col items-center">
              <VehiculoArt id={v.id} className="h-24 w-56 [@media(max-height:760px)]:h-16" />
              <span className="chip-label mt-1 !text-xs">{v.nombre}</span>
            </motion.div>
          </AnimatePresence>
        </div>

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.45 }} className="mt-5 grid grid-cols-2 gap-2 [@media(max-height:760px)]:hidden">
          {PUNTOS.map(({ I, t }) => (
            <span key={t} className="flex items-center gap-2 rounded-2xl bg-white/[.07] px-3 py-2.5 text-[13px] font-medium ring-1 ring-white/10">
              <I className="size-4 shrink-0 text-gold-400" />{t}
            </span>
          ))}
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }} className="mt-auto space-y-3 pt-6 [@media(max-height:760px)]:pt-4">
          <Link to="/registro" data-app-registro className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl gold-grad text-[17px] font-bold text-white shadow-[0_14px_34px_-12px_#ff8a00] active:scale-[.98]">
            Crear mi cuenta gratis<ChevronRight className="size-5" />
          </Link>
          <Link to="/entrar" data-app-entrar className="flex h-14 w-full items-center justify-center rounded-2xl bg-white/10 text-[17px] font-bold ring-1 ring-white/20 active:scale-[.98]">
            Ya tengo cuenta · Iniciar sesión
          </Link>
        </motion.div>
      </main>
    </div>
  );
}
