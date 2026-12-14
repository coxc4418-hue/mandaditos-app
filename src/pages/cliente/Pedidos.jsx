import { useState } from 'react';
import { Link } from 'react-router';
import { Package, RotateCcw, Star } from 'lucide-react';
import ClienteShell from '../../components/ClienteShell.jsx';
import { PedidoActivoCard } from './Home.jsx';
import { Segmented, Empty, Button, Badge } from '../../components/ui.jsx';
import { VehiculoArt } from '../../components/Vehiculos.jsx';
import { useMisPedidos } from '../../lib/store.js';
import { ESTADOS, ESTADOS_ACTIVOS, SERVICIOS } from '../../lib/servicios.js';
import { usd, fechaHora } from '../../lib/format.js';

function repetir(p) {
  try {
    sessionStorage.setItem('md-borrador', JSON.stringify({
      servicio: p.servicio, paso: 'vehiculo', origen: p.origen, destino: p.destino, refO: p.origen?.ref || '', refD: p.destino?.ref || '',
      vehiculo: p.vehiculo, f: { detalles: p.detalles, pago: p.pago }
    }));
  } catch { /* sin storage */ }
}

export default function MisPedidos() {
  const lista = useMisPedidos();
  const [tab, setTab] = useState('activos');
  const activos = (lista || []).filter((p) => ESTADOS_ACTIVOS.includes(p.estado));
  const pasados = (lista || []).filter((p) => !ESTADOS_ACTIVOS.includes(p.estado));
  const ver = tab === 'activos' ? activos : pasados;
  return (
    <ClienteShell>
      <div className="px-4 pt-5">
        <h1 className="font-display text-[clamp(1.5rem,6vw,2rem)] font-extrabold tracking-tight">Mis pedidos</h1>
        <Segmented className="mt-4" value={tab} onChange={setTab} options={[{ value: 'activos', label: `En curso (${activos.length})` }, { value: 'historial', label: `Historial (${pasados.length})` }]} />
        <div className="mt-4 space-y-2.5">
          {lista === undefined ? [1, 2, 3].map((i) => <div key={i} className="skeleton h-20" />) : ver.length === 0 ? (
            <Empty icon={Package} title={tab === 'activos' ? 'No tienes pedidos en curso' : 'Aún no hay historial'} text="Cuando pidas un delivery, envío o viaje, lo verás aquí con su chat."
              action={<Link to="/pedir"><Button>Hacer un pedido</Button></Link>} />
          ) : tab === 'activos' ? ver.map((p) => <PedidoActivoCard key={p.id} p={p} />) : ver.map((p) => (
            <div key={p.id} className="flex items-center gap-3 rounded-3xl border border-line surface p-3.5">
              <Link to={`/pedido/${p.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                <span className="grid h-14 w-20 shrink-0 place-items-center rounded-2xl surface-2"><VehiculoArt id={p.vehiculo} className="h-12 w-[72px]" /></span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2"><span className="truncate font-display font-bold">{SERVICIOS[p.servicio]?.nombre}</span><Badge tone={ESTADOS[p.estado]?.tone}>{ESTADOS[p.estado]?.t}</Badge></span>
                  <span className="block truncate text-sm text-ink-2">{p.origen?.titulo}{p.destino ? ` → ${p.destino.titulo}` : ''}</span>
                  <span className="flex flex-wrap items-center gap-x-2 text-xs text-ink-3">{p.codigo} · {fechaHora(p.creado)}{p.cotizacion && <b className="text-ink-2">{usd(p.cotizacion.monto)}</b>}{p.calificacion && <span className="flex items-center gap-0.5"><Star className="size-3 fill-gold-500 text-gold-500" />{p.calificacion}</span>}</span>
                </span>
              </Link>
              <Link to={`/pedir?s=${p.servicio}`} onClick={() => repetir(p)} className="grid size-11 shrink-0 place-items-center rounded-2xl surface-2 text-gold-600" aria-label="Repetir pedido" title="Repetir pedido"><RotateCcw className="size-5" /></Link>
            </div>
          ))}
        </div>
      </div>
    </ClienteShell>
  );
}
