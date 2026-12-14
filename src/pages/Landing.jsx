import { Link } from 'react-router';
import { motion } from 'motion/react';
import { ArrowRight, MapPin, Clock, MessageCircle, UserPlus, ClipboardCheck, PackageCheck, Download, ShieldCheck, Zap, HeartHandshake, Phone, Navigation } from 'lucide-react';
import { Logo, Button, cx } from '../components/ui.jsx';
import { VehiculoCarrusel } from '../components/Vehiculos.jsx';
import { SERVICIOS } from '../lib/servicios.js';
import { useSession } from '../lib/session.jsx';
import { SEDE, mapsLink } from '../lib/geo.js';
import { waLink, bs } from '../lib/format.js';
import { cop } from '../lib/moneda.js';
import { usePuedeInstalar, instalarApp } from '../lib/pwa.js';

const aparecer = { initial: { opacity: 0, y: 18 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: '-40px' }, transition: { duration: 0.5 } };

const MUNICIPIOS = ['Puerto Ayacucho (Atures)', 'Isla Ratón (Autana)', 'San Juan de Manapiare', 'San Fernando de Atabapo', 'La Esmeralda (Alto Orinoco)', 'San Carlos de Río Negro', 'Maroa'];

export default function Landing() {
  const { user, profile, config } = useSession();
  const puede = usePuedeInstalar();
  const dentro = !!user && !!profile;
  const cta = dentro ? '/pedir' : '/registro?next=/pedir';

  return (
    <div className="min-h-full overflow-x-clip bg-app">
      {/* Encabezado */}
      <header className="absolute inset-x-0 top-0 z-30 safe-top">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4">
          <span className="mr-auto rounded-xl"><Logo size={38} className="text-white" /></span>
          {dentro ? (
            <Link to="/" className="rounded-xl bg-white/10 px-4 py-2 text-sm font-semibold text-white backdrop-blur hover:bg-white/15">Ir a mi cuenta</Link>
          ) : (
            <>
              <Link to="/entrar" className="rounded-xl px-3 py-2 text-sm font-semibold text-white/85 hover:text-white">Entrar</Link>
              <Link to="/registro" className="hidden rounded-xl bg-white px-4 py-2 text-sm font-bold text-night-900 sm:inline-block">Crear cuenta</Link>
            </>
          )}
        </div>
      </header>

      {/* Portada */}
      <section className="relative overflow-hidden navy-grad pb-20 pt-24 text-white sm:pt-28">
        <div className="pointer-events-none absolute -left-32 top-24 size-[26rem] rounded-full bg-gold-500/25 blur-3xl" style={{ animation: 'glow 6s ease-in-out infinite' }} />
        <div className="pointer-events-none absolute -right-24 bottom-0 size-[22rem] rounded-full bg-sky/25 blur-3xl" style={{ animation: 'glow 7s ease-in-out infinite' }} />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 lg:grid-cols-2">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="text-center lg:text-left">
            <Logo full size={420} className="mx-auto max-w-[88%] drop-shadow-[0_24px_40px_rgba(0,0,0,.5)] lg:mx-0" />
            <h1 className="mt-6 font-display text-[clamp(1.9rem,7vw,3.4rem)] font-extrabold leading-[1.05] tracking-tight">
              ¡Tus mandados en <span className="brand-text">buenas manos!</span> <span className="inline-block">📦🚀</span>
            </h1>
            <p className="mx-auto mt-4 max-w-xl text-[clamp(1.02rem,3.6vw,1.2rem)] text-white/80 lg:mx-0">¿No tienes tiempo o no quieres salir? <b className="text-white">Nosotros lo hacemos por ti.</b></p>
            <div className="mt-5 flex flex-wrap justify-center gap-2 lg:justify-start">
              {['🛍️ Compras', '✉️ Envíos', '🚚 Entregas'].map((t) => (
                <span key={t} className="rounded-full border border-white/15 bg-white/10 px-4 py-2 text-[15px] font-bold backdrop-blur">{t}</span>
              ))}
            </div>
            <p className="mx-auto mt-5 max-w-xl text-white/70 lg:mx-0">Rápido, seguro y confiable. ¡Pregunta por nuestras tarifas o solicita tu delivery ya!</p>
            <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row lg:justify-start">
              <Link to={cta}><Button size="lg" className="w-full sm:w-auto" icon={ArrowRight}>Pide tu Mandadito</Button></Link>
              {!dentro && <Link to="/entrar"><Button size="lg" variant="outline" className="w-full border-white/25 text-white hover:bg-white/10 sm:w-auto">Ya tengo cuenta</Button></Link>}
            </div>
          </motion.div>
          <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6, delay: 0.15 }}
            className="rounded-[32px] surface p-4 pb-5 text-ink shadow-[0_40px_80px_-30px_rgba(0,0,0,.7)] ring-1 ring-white/10 sm:p-6">
            <VehiculoCarrusel titulo="Elige tu vehículo" />
          </motion.div>
        </div>
      </section>

      {/* Aviso del negocio */}
      {config.aviso && (
        <div className="mx-auto -mt-8 max-w-3xl px-4"><div className="relative z-10 rounded-2xl gold-grad p-4 text-center font-semibold text-white shadow-lg">{config.aviso}</div></div>
      )}

      {/* Servicios */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <motion.div {...aparecer} className="text-center">
          <span className="chip-label text-[clamp(1.3rem,5vw,2rem)]">¿Qué necesitas hoy?</span>
          <p className="mx-auto mt-4 max-w-2xl text-ink-2">Elige el servicio, marca dónde buscamos y dónde entregamos. Una asistente te confirma el precio por chat en minutos.</p>
        </motion.div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Object.values(SERVICIOS).map((s, i) => (
            <motion.div key={s.id} {...aparecer} transition={{ duration: 0.45, delay: (i % 3) * 0.08 }}>
              <Link to={dentro ? `/pedir?s=${s.id}` : `/registro?next=${encodeURIComponent(`/pedir?s=${s.id}`)}`}
                className="group flex h-full items-start gap-4 rounded-3xl border border-line surface p-5 transition hover:-translate-y-0.5 hover:shadow-[0_20px_40px_-24px_#071430]">
                <span className="grid size-14 shrink-0 place-items-center rounded-2xl gold-grad text-white shadow-[0_10px_20px_-10px_#ff6a00]"><s.icon className="size-7" /></span>
                <span className="min-w-0">
                  <span className="block font-display text-lg font-bold">{s.nombre}</span>
                  <span className="block text-xs font-semibold uppercase tracking-wide text-gold-600">{s.lema}</span>
                  <span className="mt-1.5 block text-sm text-ink-2">{s.desc}</span>
                </span>
              </Link>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Mucho que hacer */}
      <section className="px-4">
        <motion.div {...aparecer} className="relative mx-auto max-w-6xl overflow-hidden rounded-[36px] navy-grad px-6 py-12 text-white sm:px-12">
          <div className="pointer-events-none absolute -right-16 -top-16 size-72 rounded-full bg-gold-500/30 blur-3xl" />
          <div className="relative grid items-center gap-8 lg:grid-cols-[1.2fr_1fr]">
            <div>
              <h2 className="font-display text-[clamp(1.7rem,6vw,2.6rem)] font-extrabold leading-tight">¿Mucho que hacer y poco tiempo? ⏳✨</h2>
              <p className="mt-4 text-lg text-white/80">Despreocúpate. Llevamos y traemos lo que necesites hasta la puerta de tu casa u oficina.</p>
              <ul className="mt-6 space-y-3">
                {['Mercancía, documentos, comida y compras de última hora.', 'Servicio de mensajería motorizada y transporte de carga ligera.', 'Fletes, mudanzas y autobuses para viajes especiales: nosotros conseguimos el vehículo.'].map((t) => (
                  <li key={t} className="flex gap-3"><span className="mt-1 grid size-6 shrink-0 place-items-center rounded-full gold-grad text-xs font-bold">✓</span><span className="text-white/90">{t}</span></li>
                ))}
              </ul>
              <p className="mt-6 font-display text-xl font-bold">¡Pide tu Mandadito hoy mismo y ahorra tiempo!</p>
              <Link to={cta} className="mt-6 inline-block"><Button size="lg" icon={ArrowRight}>Pedir ahora</Button></Link>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[{ I: Zap, t: 'Rápido', d: 'Te respondemos en minutos' }, { I: ShieldCheck, t: 'Seguro', d: 'Conductores de confianza' }, { I: HeartHandshake, t: 'Confiable', d: 'Te acompañamos por chat' }, { I: MapPin, t: 'Todo Amazonas', d: 'Ciudad y comunidades' }].map((x) => (
                <div key={x.t} className="rounded-3xl border border-white/10 bg-white/[.06] p-4 backdrop-blur">
                  <x.I className="size-7 text-gold-400" />
                  <p className="mt-3 font-display text-lg font-bold">{x.t}</p>
                  <p className="text-sm text-white/65">{x.d}</p>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      </section>

      {/* Cómo funciona */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <motion.div {...aparecer} className="text-center"><span className="chip-label text-[clamp(1.3rem,5vw,2rem)]">Así de fácil</span></motion.div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { I: UserPlus, t: 'Regístrate', d: 'Crea tu cuenta gratis con tu nombre y WhatsApp.' },
            { I: ClipboardCheck, t: 'Haz tu pedido', d: 'Servicio, zona de recogida, entrega y tipo de vehículo.' },
            { I: MessageCircle, t: 'Coordina por chat', d: 'Tu asistente te confirma precio, hora y detalles.' },
            { I: PackageCheck, t: '¡Listo!', d: 'Sigue el estado en vivo hasta la entrega.' }
          ].map((x, i) => (
            <motion.div key={x.t} {...aparecer} transition={{ duration: 0.45, delay: i * 0.08 }} className="relative rounded-3xl border border-line surface p-6">
              <span className="absolute right-5 top-4 font-display text-5xl font-extrabold text-[var(--surface-2)]">{i + 1}</span>
              <span className="relative grid size-12 place-items-center rounded-2xl bg-gold-500/15 text-gold-600"><x.I className="size-6" /></span>
              <p className="relative mt-4 font-display text-lg font-bold">{x.t}</p>
              <p className="relative mt-1 text-sm text-ink-2">{x.d}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Cobertura y ubicación */}
      <section className="mx-auto max-w-6xl px-4 pb-16">
        <div className="grid gap-4 lg:grid-cols-2">
          <motion.div {...aparecer} className="rounded-3xl border border-line surface p-6 sm:p-8">
            <p className="flex items-center gap-2 font-display text-xl font-bold"><Navigation className="size-5 text-gold-600" />Cobertura en el estado Amazonas</p>
            <p className="mt-2 text-sm text-ink-2">Trabajamos en todo Puerto Ayacucho y coordinamos envíos y viajes especiales hacia las comunidades del estado.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {MUNICIPIOS.map((m) => <span key={m} className="rounded-full surface-2 px-3 py-1.5 text-sm font-medium">{m}</span>)}
            </div>
          </motion.div>
          <motion.div {...aparecer} className="rounded-3xl border border-line surface p-6 sm:p-8">
            <p className="flex items-center gap-2 font-display text-xl font-bold"><MapPin className="size-5 text-gold-600" />Visítanos</p>
            <p className="mt-2 text-ink-2">{config.direccion}</p>
            <p className="mt-3 flex items-center gap-2 text-sm text-ink-2"><Clock className="size-4 text-gold-600" />{config.horario}</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <a href={mapsLink(SEDE)} target="_blank" rel="noreferrer"><Button variant="soft" size="sm" icon={MapPin}>Ver en el mapa</Button></a>
              {config.whatsapp && <a href={waLink(config.whatsapp, 'Hola Mandaditos, quiero información')} target="_blank" rel="noreferrer"><Button variant="ok" size="sm" icon={MessageCircle}>WhatsApp</Button></a>}
              {config.telefono && <a href={`tel:${config.telefono}`}><Button variant="soft" size="sm" icon={Phone}>Llamar</Button></a>}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Pie */}
      <footer className="navy-grad px-4 pb-10 pt-12 text-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-6 text-center">
          <Logo full size={240} />
          <p className="max-w-xl text-white/70">Compras • Envíos • Entregas · Moto, moto carga, carro, pick-up, van, camión y autobuses para viajes especiales en el estado Amazonas.</p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link to={cta}><Button icon={ArrowRight}>Pide tu Mandadito</Button></Link>
            {puede && <Button variant="outline" className="border-white/25 text-white hover:bg-white/10" icon={Download} onClick={instalarApp}>Instalar la app</Button>}
          </div>
          {(config.tasaBCV > 0 || config.tasaCOP > 0) && <p className="text-xs text-white/45">Pagas en dólares, pesos o bolívares · Hoy 1 ${config.tasaBCV > 0 ? ` = ${bs(config.tasaBCV)}` : ''}{config.tasaCOP > 0 ? ` = ${cop(config.tasaCOP)}` : ''}</p>}
          <p className={cx('text-xs text-white/45')}>Mandaditos · RIF {config.rif} · Puerto Ayacucho, Amazonas · <Link to="/entrar?next=/admin" className="underline-offset-2 hover:underline">Acceso del equipo</Link> · <Link to="/entrar?modo=conductor" className="underline-offset-2 hover:underline">Conductores</Link></p>
        </div>
      </footer>
    </div>
  );
}
