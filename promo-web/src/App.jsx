import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useScroll, useTransform, useSpring, useMotionValue, useInView } from 'motion/react';
import {
  ShoppingBag, Package, ClipboardList, Truck, Bike, Bus, MessageCircle, ArrowRight, MapPin, ShieldCheck,
  Zap, Radio, Smartphone, BadgeCheck, CheckCheck, Sparkles, ChevronDown
} from 'lucide-react';
import { VehiculoArt } from './Vehiculos.jsx';
import { VEHICULOS } from './datos.js';
import { waUrl, APP_URL, WHATSAPP, INSTAGRAM } from './config.js';

const SERVICIOS = [
  { I: ShoppingBag, t: 'Delivery', l: 'Compras • Envíos • Entregas', d: 'Compramos, buscamos y llevamos lo que necesites hasta tu puerta.', e: '🛍️', c: '#ff8a00' },
  { I: Package, t: 'Envíos y encomiendas', l: 'De un punto a otro, seguro', d: 'Documentos, paquetes y mercancía de punto a punto, con quién recibe.', e: '📦', c: '#1e90ff' },
  { I: ClipboardList, t: 'Mandados', l: 'Trámites y diligencias', d: 'Pagos, colas, retiro de recados y diligencias por ti.', e: '📝', c: '#a855f7' },
  { I: Truck, t: 'Carga y fletes', l: 'Moto carga, pick-up y camión', d: 'Mudanzas, materiales, electrodomésticos y mercancía pesada.', e: '🚚', c: '#10b981' },
  { I: Bike, t: 'Traslados', l: 'Moto o carro, a donde vayas', d: 'Traslados de personas en Puerto Ayacucho y a todo el estado.', e: '🛵', c: '#f43f5e' },
  { I: Bus, t: 'Viajes especiales', l: 'Autobuses y grupos', d: 'Excursiones, eventos, delegaciones y viajes a comunidades.', e: '🚌', c: '#eab308' }
];
const FLOTA = ['moto', 'moto_carga', 'carro', 'camioneta', 'van', 'camion', 'autobus'];

/* ---------------------------------------------------------------- utilidades */
function Boton({ href = waUrl(), children, variante = 'wa', className = '', grande, ...p }) {
  const est = {
    wa: 'bg-wa text-white shadow-[0_12px_40px_-8px_rgba(37,211,102,.7)] hover:brightness-110',
    oro: 'bg-gradient-to-r from-gold-400 to-gold-600 text-white shadow-[0_12px_40px_-8px_rgba(255,138,0,.75)] hover:brightness-110',
    borde: 'border border-white/20 bg-white/5 text-white backdrop-blur hover:bg-white/10'
  }[variante];
  return (
    <motion.a href={href} target="_blank" rel="noreferrer" whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
      className={`inline-flex items-center justify-center gap-2 rounded-full font-bold transition ${grande ? 'h-16 px-8 text-lg' : 'h-13 px-6 text-base'} ${est} ${className}`} {...p}>
      {children}
    </motion.a>
  );
}
const IconoWA = ({ className = 'size-6' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden><path d="M17.5 14.4c-.3-.1-1.8-.9-2-1-.3-.1-.5-.1-.7.1-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1-.3-.1-1.3-.5-2.4-1.5-.9-.8-1.5-1.8-1.7-2.1-.2-.3 0-.5.1-.6l.4-.5c.2-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.8-.7 2-1.4.2-.7.2-1.3.2-1.4-.1-.1-.3-.2-.6-.3zM12 21.8c-1.8 0-3.5-.5-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4A9.8 9.8 0 1 1 12 21.8zM12 0a12 12 0 0 0-10.3 18L0 24l6.2-1.6A12 12 0 1 0 12 0z" /></svg>
);
function Aparece({ children, delay = 0, y = 40, className = '' }) {
  return (
    <motion.div initial={{ opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.7, delay, ease: [0.2, 0.8, 0.2, 1] }} className={className}>{children}</motion.div>
  );
}
function Titulo({ chip, children, sub }) {
  return (
    <div className="mx-auto max-w-3xl text-center">
      <Aparece><span className="inline-flex items-center gap-2 rounded-full border border-gold-500/40 bg-gold-500/10 px-4 py-1.5 text-xs font-bold uppercase tracking-[.2em] text-gold-300"><Sparkles className="size-3.5" />{chip}</span></Aparece>
      <Aparece delay={0.08}><h2 className="mt-5 font-display text-[clamp(2rem,6.5vw,4rem)] font-extrabold leading-[1.02] tracking-tight">{children}</h2></Aparece>
      {sub && <Aparece delay={0.16}><p className="mx-auto mt-4 max-w-2xl text-[clamp(1rem,3.5vw,1.2rem)] text-white/65">{sub}</p></Aparece>}
    </div>
  );
}

/* ---------------------------------------------------------------- confeti */
function useConfeti() {
  const [piezas, setPiezas] = useState([]);
  const lanzar = (e) => {
    const r = e?.currentTarget?.getBoundingClientRect?.();
    const x = r ? r.left + r.width / 2 : innerWidth / 2;
    const y = r ? r.top + r.height / 2 : innerHeight / 2;
    const id = Date.now();
    const nuevas = Array.from({ length: 46 }, (_, i) => ({
      id: `${id}-${i}`, x, y, dx: (Math.random() - 0.5) * 520, dy: -Math.random() * 420 - 120,
      rot: Math.random() * 720, c: ['#ff8a00', '#ffc685', '#25d366', '#1e90ff', '#fff', '#f43f5e'][i % 6],
      s: Math.random() * 8 + 6, e: Math.random() > 0.8 ? ['📦', '🛵', '⭐'][i % 3] : null
    }));
    setPiezas((p) => [...p, ...nuevas]);
    setTimeout(() => setPiezas((p) => p.filter((x) => !x.id.startsWith(String(id)))), 2200);
  };
  const capa = (
    <div className="pointer-events-none fixed inset-0 z-[80] overflow-hidden" aria-hidden>
      {piezas.map((p) => (
        <motion.span key={p.id} initial={{ x: p.x, y: p.y, opacity: 1, rotate: 0 }}
          animate={{ x: p.x + p.dx, y: [p.y, p.y + p.dy, p.y + p.dy + 700], rotate: p.rot, opacity: [1, 1, 0] }}
          transition={{ duration: 2, ease: 'easeOut', times: [0, 0.35, 1] }}
          style={{ position: 'absolute', left: 0, top: 0, width: p.e ? 'auto' : p.s, height: p.e ? 'auto' : p.s * 0.6, background: p.e ? 'none' : p.c, borderRadius: 2, fontSize: 22 }}>
          {p.e}
        </motion.span>
      ))}
    </div>
  );
  return [lanzar, capa];
}

/* ---------------------------------------------------------------- barra superior */
function Barra() {
  const { scrollYProgress, scrollY } = useScroll();
  const ancho = useSpring(scrollYProgress, { stiffness: 140, damping: 30 });
  const [solida, setSolida] = useState(false);
  useEffect(() => scrollY.on('change', (v) => setSolida(v > 40)), [scrollY]);
  return (
    <>
      <motion.div style={{ scaleX: ancho }} className="fixed inset-x-0 top-0 z-[70] h-1 origin-left bg-gradient-to-r from-gold-400 via-gold-500 to-wa" />
      <header className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${solida ? 'border-b border-white/10 bg-night-950/75 backdrop-blur-xl' : ''}`}>
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:h-20">
          <a href="#inicio" className="flex items-center gap-2"><img src="/logo-sm.webp" alt="Mandaditos" className="h-10 w-auto sm:h-12" /></a>
          <nav className="ml-auto hidden items-center gap-7 text-sm font-semibold text-white/75 md:flex">
            <a href="#servicios" className="hover:text-white">Servicios</a>
            <a href="#como" className="hover:text-white">Cómo funciona</a>
            <a href="#flota" className="hover:text-white">Flota</a>
            <a href="#pago" className="hover:text-white">Pagos</a>
          </nav>
          <Boton className="ml-auto !h-11 !px-5 text-sm md:ml-4"><IconoWA className="size-5" />Pedir ya</Boton>
        </div>
      </header>
    </>
  );
}

/* ---------------------------------------------------------------- portada */
function Portada({ onConfeti }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const yTxt = useTransform(scrollYProgress, [0, 1], [0, 160]);
  const yMoto = useTransform(scrollYProgress, [0, 1], [0, -120]);
  const op = useTransform(scrollYProgress, [0, 0.8], [1, 0]);
  // Inclinación con el mouse
  const mx = useMotionValue(0); const my = useMotionValue(0);
  const rx = useSpring(useTransform(my, [-0.5, 0.5], [10, -10]), { stiffness: 120, damping: 14 });
  const ry = useSpring(useTransform(mx, [-0.5, 0.5], [-14, 14]), { stiffness: 120, damping: 14 });
  const palabras = ['tu comida', 'tus paquetes', 'tu mudanza', 'tus trámites', 'tu viaje', 'tus compras'];
  const [i, setI] = useState(0);
  useEffect(() => { const t = setInterval(() => setI((n) => (n + 1) % palabras.length), 2200); return () => clearInterval(t); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <section id="inicio" ref={ref} className="relative min-h-[100svh] overflow-hidden pt-24"
      onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); mx.set((e.clientX - r.left) / r.width - 0.5); my.set((e.clientY - r.top) / r.height - 0.5); }}>
      {/* Fondo */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,#0f2350_0%,#040b1f_65%)]" />
      <div className="aurora -left-40 top-10 size-[34rem] bg-gold-500" />
      <div className="aurora -right-40 top-40 size-[30rem] bg-[#1e90ff]" style={{ animationDelay: '-5s' }} />
      <div className="aurora bottom-0 left-1/3 size-[24rem] bg-[#a855f7]" style={{ animationDelay: '-9s', opacity: 0.3 }} />
      <div className="absolute inset-x-0 bottom-0 h-[45%] [perspective:500px]"><div className="rejilla absolute inset-0 origin-bottom [transform:rotateX(60deg)]" /></div>
      {/* Emojis flotando */}
      {['📦', '🛵', '🍔', '🛒', '💊', '📄', '🎁', '🚚'].map((e, k) => (
        <motion.span key={e} className="pointer-events-none absolute select-none text-3xl sm:text-4xl" style={{ left: `${(k * 13 + 5) % 92}%`, top: `${(k * 23 + 18) % 70}%` }}
          animate={{ y: [0, -24, 0], rotate: [0, k % 2 ? 12 : -12, 0] }} transition={{ duration: 4 + k * 0.4, repeat: Infinity, ease: 'easeInOut' }}>
          <span className="opacity-40 blur-[0.5px]">{e}</span>
        </motion.span>
      ))}

      <div className="relative mx-auto grid max-w-7xl items-center gap-6 px-4 pb-16 lg:grid-cols-[1.1fr_1fr]">
        <motion.div style={{ y: yTxt, opacity: op }} className="text-center lg:text-left">
          <motion.span initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.1 }}
            className="inline-flex items-center gap-2 rounded-full border border-wa/40 bg-wa/10 px-4 py-1.5 text-sm font-bold text-wa">
            <span className="relative flex size-2.5"><span className="absolute inline-flex size-full animate-ping rounded-full bg-wa opacity-75" /><span className="relative inline-flex size-2.5 rounded-full bg-wa" /></span>
            Activos ahora en Puerto Ayacucho
          </motion.span>
          <h1 className="mt-6 font-display text-[clamp(2.6rem,10vw,6.2rem)] font-extrabold leading-[0.95] tracking-tight">
            {'¡Tus mandados'.split(' ').map((w, k) => (
              <motion.span key={k} className="mr-[0.25em] inline-block" initial={{ opacity: 0, y: 60, rotate: 6 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ delay: 0.2 + k * 0.1, type: 'spring', stiffness: 120, damping: 12 }}>{w}</motion.span>
            ))}
            <br />
            <motion.span className="brillo inline-block" initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.5, type: 'spring', stiffness: 110, damping: 10 }}>en buenas manos!</motion.span>
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-[clamp(1.1rem,4vw,1.45rem)] font-medium text-white/80 lg:mx-0">
            Llevamos{' '}
            <span className="relative inline-flex h-[1.35em] min-w-[9ch] overflow-hidden align-bottom">
              <AnimatePresence mode="popLayout">
                <motion.b key={palabras[i]} initial={{ y: '100%', opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: '-100%', opacity: 0 }} transition={{ type: 'spring', stiffness: 200, damping: 20 }}
                  className="text-gold-400">{palabras[i]}</motion.b>
              </AnimatePresence>
            </span>
            <br className="sm:hidden" /> a donde la necesites. <b className="text-white">Tú descansas, nosotros lo hacemos.</b>
          </p>
          <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center lg:justify-start">
            <Boton grande className="pulso relative w-full sm:w-auto" onClick={onConfeti}><IconoWA />Escríbenos por WhatsApp</Boton>
            <Boton grande variante="borde" href={APP_URL} className="w-full sm:w-auto"><Smartphone className="size-5" />Pide desde la app</Boton>
          </div>
          <div className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm font-semibold text-white/60 lg:justify-start">
            <span className="flex items-center gap-1.5"><Zap className="size-4 text-gold-400" />Rápido</span>
            <span className="flex items-center gap-1.5"><ShieldCheck className="size-4 text-wa" />Seguro</span>
            <span className="flex items-center gap-1.5"><BadgeCheck className="size-4 text-[#1e90ff]" />Confiable</span>
            <span className="flex items-center gap-1.5"><MapPin className="size-4 text-[#f43f5e]" />Todo Amazonas</span>
          </div>
        </motion.div>

        {/* Escena: ruta + moto */}
        <motion.div style={{ y: yMoto, rotateX: rx, rotateY: ry }} className="relative mx-auto aspect-[6/5] w-full max-w-[620px] [perspective:1000px] [transform-style:preserve-3d]">
          <motion.div initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.4, duration: 0.8 }}
            className="absolute inset-[6%] rounded-[2.5rem] border border-white/10 bg-gradient-to-br from-white/10 to-white/[.02] shadow-[0_40px_120px_-30px_rgba(255,138,0,.5)] backdrop-blur-sm">
            <svg viewBox="0 0 580 330" className="absolute inset-x-[4%] top-[6%] w-[92%]" aria-hidden>
              <defs><linearGradient id="lr" x1="0" x2="1"><stop offset="0" stopColor="#ffc685" /><stop offset="1" stopColor="#ff8a00" /></linearGradient></defs>
              {[60, 140, 220, 300].map((y) => <line key={y} x1="0" x2="580" y1={y} y2={y} stroke="rgba(255,255,255,.05)" />)}
              {[80, 200, 320, 440].map((x) => <line key={x} y1="0" y2="330" x1={x} x2={x} stroke="rgba(255,255,255,.05)" />)}
              <path d="M20,250 C120,120 200,300 300,170 S470,60 560,140" fill="none" stroke="rgba(255,255,255,.12)" strokeWidth="10" strokeLinecap="round" />
              <motion.path d="M20,250 C120,120 200,300 300,170 S470,60 560,140" fill="none" stroke="url(#lr)" strokeWidth="5" strokeLinecap="round" strokeDasharray="1 0"
                initial={{ pathLength: 0 }} animate={{ pathLength: [0, 1, 1] }} transition={{ duration: 4.25, repeat: Infinity, times: [0, 0.85, 1], ease: 'linear' }} />
              <circle cx="20" cy="250" r="9" fill="#ff8a00" /><circle cx="20" cy="250" r="16" fill="none" stroke="#ff8a00" strokeOpacity=".4" />
              <g transform="translate(560 140)"><path d="M0,-30 a14,14 0 1 1 0.1,0 z" transform="translate(0 6)" fill="#25d366" /><circle cy="-18" r="5" fill="#fff" /></g>
              <g>
                <circle r="22" fill="#ff8a00" opacity=".35"><animate attributeName="r" values="16;26;16" dur="1.2s" repeatCount="indefinite" /></circle>
                <circle r="17" fill="#fff" />
                <text textAnchor="middle" dominantBaseline="central" fontSize="20">🛵</text>
                <animateMotion dur="4.25s" repeatCount="indefinite" keyPoints="0;1;1" keyTimes="0;0.85;1" calcMode="linear" path="M20,250 C120,120 200,300 300,170 S470,60 560,140" />
              </g>
            </svg>
            <motion.div animate={{ y: [0, -8, 0] }} transition={{ duration: 3, repeat: Infinity }}
              className="absolute right-[5%] top-[2%] rounded-2xl border border-white/15 bg-night-900/90 px-3 py-2 text-xs shadow-xl backdrop-blur sm:text-sm">
              <p className="flex items-center gap-1.5 font-bold text-wa"><Radio className="size-3.5" />En camino</p>
              <p className="text-white/60">Llega en ~12 min</p>
            </motion.div>
          </motion.div>
          {/* Moto grande */}
          <div className="absolute -bottom-2 left-1/2 w-[92%] -translate-x-1/2 [transform:translateZ(60px)]">
            <div className="absolute inset-y-[30%] -left-[8%] right-[55%] overflow-hidden" aria-hidden>
              {[0, 1, 2, 3, 4].map((k) => <span key={k} className="velocidad absolute h-1 rounded-full bg-gradient-to-l from-gold-400 to-transparent" style={{ top: `${k * 22}%`, width: `${50 + k * 9}%`, right: 0, animationDelay: `${k * 0.14}s` }} />)}
            </div>
            <div className="rebote"><VehiculoArt id="moto" className="relative w-full drop-shadow-[0_30px_30px_rgba(0,0,0,.55)]" /></div>
            <div className="mx-auto -mt-[6%] h-6 w-[70%] rounded-[100%] bg-black/50 blur-xl" />
          </div>
        </motion.div>
      </div>
      <a href="#servicios" className="absolute bottom-5 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-1 text-xs font-semibold text-white/50 sm:flex">
        Desliza<motion.span animate={{ y: [0, 6, 0] }} transition={{ duration: 1.4, repeat: Infinity }}><ChevronDown className="size-5" /></motion.span>
      </a>
    </section>
  );
}

/* ---------------------------------------------------------------- cinta */
function Cinta() {
  const items = ['DELIVERY', 'ENVÍOS', 'MANDADOS', 'FLETES', 'MUDANZAS', 'TRASLADOS', 'VIAJES ESPECIALES', 'COMPRAS'];
  const fila = (rev) => (
    <div className={`flex w-max gap-8 py-4 ${rev ? 'cinta-rev' : 'cinta'}`}>
      {[...items, ...items].map((t, k) => (
        <span key={k} className="flex items-center gap-8 font-display text-2xl font-extrabold tracking-tight sm:text-4xl">{t}<span className="text-xl">{['🛵', '📦', '⚡', '🚚'][k % 4]}</span></span>
      ))}
    </div>
  );
  return (
    <div className="relative z-10 -my-6 overflow-hidden py-10">
      <div className="-rotate-2 scale-105 bg-gradient-to-r from-gold-500 via-gold-400 to-gold-600 text-night-950 shadow-[0_20px_60px_-10px_rgba(255,138,0,.6)]">{fila(false)}</div>
      <div className="-mt-3 rotate-2 scale-105 border-y border-white/10 bg-night-900 text-white/80">{fila(true)}</div>
    </div>
  );
}

/* ---------------------------------------------------------------- servicios */
function Tarjeta({ s, k }) {
  const mx = useMotionValue(0); const my = useMotionValue(0);
  const rx = useSpring(useTransform(my, [-0.5, 0.5], [12, -12]), { stiffness: 200, damping: 15 });
  const ry = useSpring(useTransform(mx, [-0.5, 0.5], [-12, 12]), { stiffness: 200, damping: 15 });
  const [luz, setLuz] = useState({ x: 50, y: 50 });
  return (
    <Aparece delay={(k % 3) * 0.08}>
      <motion.div style={{ rotateX: rx, rotateY: ry, transformPerspective: 900 }}
        onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width; const y = (e.clientY - r.top) / r.height; mx.set(x - 0.5); my.set(y - 0.5); setLuz({ x: x * 100, y: y * 100 }); }}
        onPointerLeave={() => { mx.set(0); my.set(0); }}
        className="group relative h-full overflow-hidden rounded-[2rem] border border-white/10 bg-white/[.04] p-7 backdrop-blur">
        <div className="pointer-events-none absolute inset-0 opacity-0 transition group-hover:opacity-100" style={{ background: `radial-gradient(400px circle at ${luz.x}% ${luz.y}%, ${s.c}33, transparent 60%)` }} />
        <span className="absolute -right-6 -top-8 select-none text-[8rem] opacity-[.08] transition duration-500 group-hover:rotate-12 group-hover:scale-110 group-hover:opacity-20">{s.e}</span>
        <div className="relative grid size-16 place-items-center rounded-2xl text-white shadow-lg" style={{ background: `linear-gradient(135deg, ${s.c}, ${s.c}aa)`, boxShadow: `0 16px 40px -12px ${s.c}` }}><s.I className="size-8" /></div>
        <p className="relative mt-6 text-xs font-bold uppercase tracking-[.18em]" style={{ color: s.c }}>{s.l}</p>
        <h3 className="relative mt-1.5 font-display text-2xl font-extrabold">{s.t}</h3>
        <p className="relative mt-2 text-white/65">{s.d}</p>
        <a href={waUrl(`¡Hola Mandaditos! 👋 Quiero pedir: ${s.t}.`)} target="_blank" rel="noreferrer" className="relative mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-white/90 transition group-hover:gap-3">
          Pedir {s.t.toLowerCase()} <ArrowRight className="size-4" />
        </a>
      </motion.div>
    </Aparece>
  );
}
function Servicios() {
  return (
    <section id="servicios" className="relative px-4 py-28">
      <Titulo chip="Lo que hacemos" sub="Si se puede llevar, buscar, comprar o trasladar, nosotros lo hacemos. Una sola llamada y listo.">
        Todo lo que necesitas, <span className="brillo">en un solo lugar</span>
      </Titulo>
      <div className="mx-auto mt-16 grid max-w-6xl gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {SERVICIOS.map((s, k) => <Tarjeta key={s.t} s={s} k={k} />)}
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- cómo funciona */
const CHAT = [
  { de: 'yo', t: 'Hola 👋 necesito que me busquen un mercado en el centro' },
  { de: 'ellos', t: '¡Claro! ¿A qué dirección lo llevamos? 🛵' },
  { de: 'yo', t: 'Al Barrio Unión, casa azul 🏠' },
  { de: 'ellos', t: 'Listo ✅ el precio es este y sale en 10 min', precio: true },
  { de: 'yo', t: '¡Perfecto, dale! 🙌' },
  { de: 'ellos', t: '🛵 Tu conductor va en camino', estado: true }
];
function Telefono() {
  const ref = useRef(null);
  const visto = useInView(ref, { margin: '-100px' });
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!visto) return undefined;
    const t = setInterval(() => setN((x) => (x >= CHAT.length + 2 ? 0 : x + 1)), 1300);
    return () => clearInterval(t);
  }, [visto]);
  const mostrar = CHAT.slice(0, Math.min(n, CHAT.length));
  return (
    <div ref={ref} className="relative mx-auto w-[290px] sm:w-[320px]">
      <div className="absolute -inset-10 rounded-full bg-gold-500/25 blur-3xl" />
      <div className="borde-vivo relative rounded-[3rem] bg-night-950 p-3 shadow-2xl">
        <div className="relative h-[560px] overflow-hidden rounded-[2.4rem] bg-[#0b1834]">
          <div className="flex items-center gap-3 border-b border-white/10 bg-night-900 px-4 pb-3 pt-8">
            <img src="/icon-512.png" alt="" className="size-10 rounded-full" />
            <div><p className="text-sm font-bold">Mandaditos</p><p className="flex items-center gap-1 text-[11px] text-wa"><span className="size-1.5 rounded-full bg-wa" />en línea</p></div>
          </div>
          <div className="flex flex-col gap-2 p-3">
            <AnimatePresence>
              {mostrar.map((m, k) => (
                <motion.div key={k} layout initial={{ opacity: 0, y: 20, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 22 }}
                  className={`max-w-[85%] rounded-2xl px-3 py-2 text-[13px] leading-snug ${m.de === 'yo' ? 'ml-auto rounded-br-md bg-gradient-to-br from-gold-400 to-gold-600 text-white' : 'rounded-bl-md bg-white/10'}`}>
                  {m.precio && <p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-gold-300">💰 Cotización</p>}
                  {m.t}
                  {m.de === 'yo' && <CheckCheck className="ml-1 inline size-3.5 text-white/80" />}
                </motion.div>
              ))}
            </AnimatePresence>
            {n > 0 && n < CHAT.length && CHAT[n]?.de === 'ellos' && (
              <div className="flex w-14 gap-1 rounded-2xl rounded-bl-md bg-white/10 px-3 py-3">
                {[0, 1, 2].map((k) => <motion.span key={k} className="size-1.5 rounded-full bg-white/60" animate={{ y: [0, -4, 0] }} transition={{ duration: 0.6, repeat: Infinity, delay: k * 0.12 }} />)}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
function Como() {
  const pasos = [
    { e: '💬', t: 'Escríbenos', d: 'Por WhatsApp o desde la app. Cuéntanos qué necesitas y a dónde.' },
    { e: '💰', t: 'Te damos el precio', d: 'Una asistente real te responde por chat con el precio y la hora.' },
    { e: '🛵', t: 'Sale tu conductor', d: 'Aceptas y asignamos el vehículo ideal. Lo sigues en vivo.' },
    { e: '🎉', t: '¡Listo!', d: 'Recibes tu pedido y pagas como prefieras. Así de fácil.' }
  ];
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 70%', 'end 60%'] });
  const alto = useTransform(scrollYProgress, [0, 1], ['0%', '100%']);
  return (
    <section id="como" className="relative overflow-hidden px-4 py-28">
      <div className="aurora -right-40 top-20 size-[30rem] bg-gold-500" style={{ opacity: 0.25 }} />
      <Titulo chip="Así de fácil" sub="Sin vueltas ni complicaciones. En minutos tienes a alguien resolviendo por ti.">
        Pides en segundos, <span className="brillo">lo resolvemos ya</span>
      </Titulo>
      <div className="mx-auto mt-16 grid max-w-6xl items-center gap-14 lg:grid-cols-2">
        <Telefono />
        <div ref={ref} className="relative pl-12">
          <div className="absolute bottom-4 left-[19px] top-4 w-1 rounded-full bg-white/10"><motion.div style={{ height: alto }} className="w-full rounded-full bg-gradient-to-b from-gold-400 to-wa" /></div>
          {pasos.map((p, k) => (
            <Aparece key={p.t} delay={k * 0.05} className="relative pb-10 last:pb-0">
              <span className="absolute -left-12 top-0 grid size-10 place-items-center rounded-full bg-night-800 text-xl ring-4 ring-night-950">{p.e}</span>
              <p className="text-xs font-bold uppercase tracking-[.2em] text-gold-400">Paso {k + 1}</p>
              <h3 className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">{p.t}</h3>
              <p className="mt-1.5 text-white/65">{p.d}</p>
            </Aparece>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- flota (scroll horizontal) */
function Flota() {
  const ref = useRef(null);
  const fila = useRef(null);
  const [dist, setDist] = useState(0);
  useEffect(() => {
    const medir = () => setDist(Math.max(0, (fila.current?.scrollWidth || 0) - innerWidth));
    medir(); addEventListener('resize', medir);
    return () => removeEventListener('resize', medir);
  }, []);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const x = useTransform(scrollYProgress, [0.05, 0.95], [0, -dist]);
  return (
    <section id="flota" ref={ref} className="relative h-[320vh]">
      <div className="sticky top-0 flex h-[100svh] flex-col justify-center overflow-hidden">
        <div className="px-4"><Titulo chip="Nuestra flota" sub="Desde un sobre hasta una mudanza o una excursión completa. Tenemos el vehículo justo.">
          7 vehículos, <span className="brillo">cero excusas</span>
        </Titulo></div>
        <motion.div ref={fila} style={{ x }} className="mt-12 flex w-max gap-6 px-4 sm:px-10">
          {FLOTA.map((id, k) => {
            const v = VEHICULOS[id];
            return (
              <div key={id} className="relative w-[78vw] max-w-[420px] shrink-0 overflow-hidden rounded-[2rem] border border-white/10 bg-gradient-to-br from-white/[.08] to-white/[.02] p-6">
                <span className="absolute right-5 top-4 font-display text-7xl font-extrabold text-white/[.06]">0{k + 1}</span>
                <div className="relative grid h-44 place-items-center rounded-3xl bg-gradient-to-b from-white to-[#dfe5f2]">
                  <motion.div whileHover={{ x: 12, rotate: -2 }} className="w-[86%]"><VehiculoArt id={id} className="w-full" /></motion.div>
                </div>
                <h3 className="mt-5 font-display text-2xl font-extrabold">{v.nombre}</h3>
                <p className="mt-1 text-white/65">{v.cap}</p>
                <p className="mt-3 inline-flex rounded-full bg-gold-500/15 px-3 py-1 text-xs font-bold text-gold-300">{v.capViaje}</p>
              </div>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- pagos */
function Pago() {
  const monedas = [
    { s: '$', t: 'Dólares', d: 'Efectivo, Zelle o Binance', g: 'from-[#34d399] to-[#047857]' },
    { s: 'COP', t: 'Pesos colombianos', d: 'Efectivo o Nequi', g: 'from-[#fde047] to-[#ca8a04]' },
    { s: 'Bs', t: 'Bolívares', d: 'Pago móvil, transferencia o efectivo', g: 'from-[#60a5fa] to-[#1d4ed8]' }
  ];
  return (
    <section id="pago" className="relative px-4 py-28">
      <Titulo chip="Paga como quieras" sub="Te damos el precio en la moneda que prefieras, a la tasa del día. Sin sorpresas.">
        Dólares, pesos o bolívares: <span className="brillo">tú eliges</span>
      </Titulo>
      <div className="mx-auto mt-16 grid max-w-5xl gap-10 sm:grid-cols-3">
        {monedas.map((m, k) => (
          <Aparece key={m.s} delay={k * 0.1} className="text-center">
            <div className="mx-auto size-36 [perspective:800px]">
              <div className="moneda relative size-full" style={{ animationDelay: `${k * 0.6}s` }}>
                <div className={`cara bg-gradient-to-br ${m.g} shadow-[inset_0_-8px_20px_rgba(0,0,0,.25),0_20px_50px_-15px_rgba(0,0,0,.6)] ring-8 ring-white/20`}>
                  <span className="font-display text-4xl font-extrabold text-white drop-shadow">{m.s}</span>
                </div>
                <div className={`cara bg-gradient-to-br ${m.g} ring-8 ring-white/20 [transform:rotateY(180deg)]`}><img src="/icon-512.png" alt="" className="size-20 rounded-full" /></div>
              </div>
            </div>
            <h3 className="mt-6 font-display text-2xl font-extrabold">{m.t}</h3>
            <p className="mt-1 text-white/60">{m.d}</p>
          </Aparece>
        ))}
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- beneficios */
function Beneficios() {
  const b = [
    { I: Radio, t: 'Sigue tu pedido en vivo', d: 'Ves en qué va tu mandado, paso a paso.' },
    { I: ShieldCheck, t: 'Conductores verificados', d: 'Con sus documentos y vehículo registrados.' },
    { I: MessageCircle, t: 'Atención real por chat', d: 'Personas de verdad, no robots.' },
    { I: MapPin, t: 'Todo el estado Amazonas', d: 'Puerto Ayacucho y viajes a comunidades.' }
  ];
  return (
    <section className="px-4 py-20">
      <div className="mx-auto grid max-w-6xl gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {b.map((x, k) => (
          <Aparece key={x.t} delay={k * 0.07}>
            <div className="h-full rounded-3xl border border-white/10 bg-white/[.03] p-6 transition hover:-translate-y-1 hover:border-gold-500/40">
              <x.I className="size-8 text-gold-400" />
              <h3 className="mt-4 font-display text-lg font-bold">{x.t}</h3>
              <p className="mt-1 text-sm text-white/60">{x.d}</p>
            </div>
          </Aparece>
        ))}
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- llamado final */
function Final({ onConfeti }) {
  return (
    <section className="relative overflow-hidden px-4 py-32">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,138,0,.35),transparent_60%)]" />
      <div className="aurora left-1/2 top-1/2 size-[36rem] -translate-x-1/2 -translate-y-1/2 bg-gold-500" style={{ opacity: 0.35 }} />
      <Aparece className="relative mx-auto max-w-4xl text-center">
        <motion.div animate={{ rotate: [0, -8, 8, 0], scale: [1, 1.1, 1] }} transition={{ duration: 2.4, repeat: Infinity }} className="text-7xl sm:text-8xl">🛵</motion.div>
        <h2 className="mt-6 font-display text-[clamp(2.4rem,9vw,5.5rem)] font-extrabold leading-[0.95] tracking-tight">
          ¿Qué necesitas <span className="brillo">hoy?</span>
        </h2>
        <p className="mx-auto mt-5 max-w-xl text-[clamp(1.05rem,4vw,1.35rem)] text-white/75">Escríbenos ahora y en minutos alguien está resolviendo por ti. ¡Pregunta por nuestras tarifas!</p>
        <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Boton grande className="pulso relative w-full sm:w-auto" onClick={onConfeti}><IconoWA />Pedir por WhatsApp</Boton>
          <Boton grande variante="oro" href={APP_URL} className="w-full sm:w-auto">Descargar / abrir la app<ArrowRight className="size-5" /></Boton>
        </div>
      </Aparece>
    </section>
  );
}

function Pie() {
  return (
    <footer className="border-t border-white/10 px-4 py-10 text-center text-sm text-white/50">
      <img src="/logo-sm.webp" alt="Mandaditos" className="mx-auto h-12 w-auto opacity-90" />
      <p className="mt-3">Delivery, envíos, mandados, fletes y traslados · Puerto Ayacucho, Amazonas, Venezuela</p>
      <p className="mt-1 flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
        <a href={APP_URL} className="hover:text-white">Abrir la app</a>
        {WHATSAPP && <a href={waUrl()} className="hover:text-white">WhatsApp</a>}
        {INSTAGRAM && <a href={`https://instagram.com/${INSTAGRAM}`} className="hover:text-white">Instagram</a>}
      </p>
      <p className="mt-4 text-xs text-white/30">© {new Date().getFullYear()} Mandaditos · RIF J-50890548-2</p>
    </footer>
  );
}

/* ---------------------------------------------------------------- botón flotante */
function Flotante({ onConfeti }) {
  const [ver, setVer] = useState(false);
  const [globo, setGlobo] = useState(false);
  useEffect(() => {
    const f = () => setVer(scrollY > 500);
    addEventListener('scroll', f, { passive: true }); f();
    const t = setTimeout(() => setGlobo(true), 6000);
    return () => { removeEventListener('scroll', f); clearTimeout(t); };
  }, []);
  return (
    <AnimatePresence>
      {ver && (
        <motion.div initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0, opacity: 0 }}
          className="fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-4 z-50 flex items-end gap-3">
          <AnimatePresence>
            {globo && (
              <motion.button type="button" onClick={() => setGlobo(false)} initial={{ opacity: 0, x: 20, scale: 0.8 }} animate={{ opacity: 1, x: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }}
                className="mb-2 max-w-[200px] rounded-2xl rounded-br-sm bg-white px-4 py-2.5 text-left text-sm font-semibold text-night-950 shadow-2xl">
                ¿Te ayudamos con un mandado? 🛵
              </motion.button>
            )}
          </AnimatePresence>
          <a href={waUrl()} target="_blank" rel="noreferrer" onClick={onConfeti} aria-label="Escribir por WhatsApp"
            className="pulso relative grid size-16 place-items-center rounded-full bg-wa text-white shadow-[0_10px_40px_-5px_rgba(37,211,102,.8)]">
            <IconoWA className="size-8" />
          </a>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ---------------------------------------------------------------- luz que sigue al cursor */
function Cursor() {
  const x = useMotionValue(-500); const y = useMotionValue(-500);
  const sx = useSpring(x, { stiffness: 300, damping: 40 }); const sy = useSpring(y, { stiffness: 300, damping: 40 });
  useEffect(() => {
    if (!matchMedia('(pointer: fine)').matches) return undefined;
    const f = (e) => { x.set(e.clientX - 200); y.set(e.clientY - 200); };
    addEventListener('pointermove', f);
    return () => removeEventListener('pointermove', f);
  }, [x, y]);
  return <motion.div aria-hidden style={{ x: sx, y: sy }} className="pointer-events-none fixed left-0 top-0 z-0 size-[400px] rounded-full bg-gold-500/10 blur-3xl" />;
}

export default function App() {
  const [confeti, capa] = useConfeti();
  return (
    <div className="grano relative">
      <Cursor />
      <Barra />
      <main className="relative">
        <Portada onConfeti={confeti} />
        <Cinta />
        <Servicios />
        <Como />
        <Flota />
        <Pago />
        <Beneficios />
        <Final onConfeti={confeti} />
      </main>
      <Pie />
      <Flotante onConfeti={confeti} />
      {capa}
    </div>
  );
}
