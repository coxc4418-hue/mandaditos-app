import { Link } from 'react-router';
import { motion } from 'motion/react';
import { ChevronRight, MessageCircle, Clock, Megaphone, MoonStar } from 'lucide-react';
import ClienteShell from '../../components/ClienteShell.jsx';
import { VehiculoCarrusel, VehiculoArt } from '../../components/Vehiculos.jsx';
import { Badge, cx } from '../../components/ui.jsx';
import { useSession } from '../../lib/session.jsx';
import { useMisPedidos } from '../../lib/store.js';
import { SERVICIOS, ESTADOS, ESTADOS_ACTIVOS, VEHICULOS } from '../../lib/servicios.js';
import { hace, bs } from '../../lib/format.js';
import { cop } from '../../lib/moneda.js';

function saludo() {
  const h = new Date().getHours();
  return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
}

export function PedidoActivoCard({ p }) {
  const e = ESTADOS[p.estado];
  return (
    <Link to={`/pedido/${p.id}`} className="flex items-center gap-3 rounded-3xl border border-line surface p-3.5 transition active:scale-[.99] hover:shadow-md">
      <span className="relative grid h-14 w-20 shrink-0 place-items-center rounded-2xl surface-2">
        <VehiculoArt id={p.vehiculo} className="h-12 w-[72px]" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="truncate font-display font-bold">{SERVICIOS[p.servicio]?.nombre}</span>
          <Badge tone={e?.tone}>{e?.t}</Badge>
        </span>
        <span className="mt-0.5 block truncate text-sm text-ink-2">{p.ultimo?.texto || p.destino?.titulo || p.origen?.titulo}</span>
        <span className="block text-xs text-ink-3">{p.codigo} · {hace(p.actualizado || p.creado)}</span>
      </span>
      {p.noLeidoCliente > 0 ? (
        <span className="grid min-w-7 place-items-center rounded-full bg-bad px-2 py-1 text-xs font-bold text-white"><MessageCircle className="mr-0.5 inline size-3" />{p.noLeidoCliente}</span>
      ) : <ChevronRight className="size-5 shrink-0 text-ink-3" />}
    </Link>
  );
}

export default function Home() {
  const { profile, config } = useSession();
  const lista = useMisPedidos();
  const activos = (lista || []).filter((p) => ESTADOS_ACTIVOS.includes(p.estado));
  const nombre = profile?.nombre?.split(' ')[0] || '';

  return (
    <ClienteShell>
      <div className="px-4 pt-5">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <p className="text-sm font-medium text-ink-3">{saludo()}{nombre ? `, ${nombre}` : ''} 👋</p>
          <h1 className="mt-1 font-display text-[clamp(1.55rem,6.4vw,2.2rem)] font-extrabold leading-tight tracking-tight">¿Qué mandadito te hacemos hoy?</h1>
        </motion.div>

        {!config.abierto && (
          <div className="mt-4 flex items-start gap-3 rounded-2xl bg-night-700/10 p-4 text-sm dark:bg-white/5">
            <MoonStar className="mt-0.5 size-5 shrink-0 text-sky" />
            <p><b>Estamos fuera de horario.</b> Puedes dejar tu solicitud y te atendemos apenas abramos. <span className="text-ink-3">({config.horario})</span></p>
          </div>
        )}
        {config.aviso && (
          <div className="mt-4 flex items-start gap-3 rounded-2xl gold-grad p-4 text-sm font-semibold text-white shadow-md">
            <Megaphone className="mt-0.5 size-5 shrink-0" /><p>{config.aviso}</p>
          </div>
        )}

        {activos.length > 0 && (
          <section className="mt-6">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">En curso</h2>
              <Link to="/pedidos" className="text-sm font-semibold text-gold-600">Ver todos</Link>
            </div>
            <div className="space-y-2.5">{activos.slice(0, 3).map((p) => <PedidoActivoCard key={p.id} p={p} />)}</div>
          </section>
        )}

        <section className="mt-7">
          <h2 className="mb-3 font-display text-lg font-bold">Servicios</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {Object.values(SERVICIOS).map((s, i) => (
              <motion.div key={s.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 * i }}>
                <Link to={`/pedir?s=${s.id}`} data-servicio={s.id}
                  className={cx('group relative flex h-full min-h-[132px] flex-col overflow-hidden rounded-3xl p-4 transition active:scale-[.98]',
                    i === 0 ? 'gold-grad text-white shadow-[0_16px_30px_-16px_#ff6a00]' : 'border border-line surface hover:shadow-md')}>
                  <span className={cx('grid size-11 place-items-center rounded-2xl', i === 0 ? 'bg-white/20' : 'bg-gold-500/15 text-gold-600')}><s.icon className="size-6" /></span>
                  <span className="mt-auto pt-3 font-display text-[16px] font-bold leading-tight">{s.nombre}</span>
                  <span className={cx('mt-0.5 text-xs leading-snug', i === 0 ? 'text-white/85' : 'text-ink-3')}>{s.lema}</span>
                </Link>
              </motion.div>
            ))}
          </div>
        </section>

        <section className="mt-8 rounded-[32px] border border-line surface px-3 py-5 sm:px-6">
          <VehiculoCarrusel titulo="Nuestros vehículos" />
        </section>

        <section className="mt-6 rounded-[28px] navy-grad p-6 text-white">
          <p className="font-display text-xl font-bold">¿Mucho que hacer y poco tiempo? ⏳✨</p>
          <p className="mt-2 text-white/80">Llevamos y traemos lo que necesites hasta la puerta de tu casa u oficina: mercancía, documentos, comida y compras de última hora.</p>
          <Link to="/pedir" className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-night-900">Pide tu Mandadito <ChevronRight className="size-4" /></Link>
        </section>

        <p className="mt-6 flex items-center justify-center gap-1.5 text-center text-xs text-ink-3">
          <Clock className="size-3.5" />{config.horario}{config.tasaBCV > 0 && <> · BCV {bs(config.tasaBCV)}</>}{config.tasaCOP > 0 && <> · {cop(config.tasaCOP)}</>}
        </p>
        <p className="sr-only">{Object.keys(VEHICULOS).length} tipos de vehículo</p>
      </div>
    </ClienteShell>
  );
}
