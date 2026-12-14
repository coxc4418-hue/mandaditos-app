import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Search, Download, ListChecks } from 'lucide-react';
import { Badge, Button, Empty, cx } from '../../components/ui.jsx';
import { VehiculoArt } from '../../components/Vehiculos.jsx';
import { useAdmin } from './AdminApp.jsx';
import { SERVICIOS, VEHICULOS, ESTADOS } from '../../lib/servicios.js';
import { usd, fechaHora, toDate } from '../../lib/format.js';

export function descargarCSV(nombre, filas) {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = '﻿' + filas.map((f) => f.map(esc).join(';')).join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = nombre;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

export default function PedidosAdmin() {
  const { pedidos } = useAdmin();
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const [estado, setEstado] = useState('');
  const [servicio, setServicio] = useState('');
  const lista = useMemo(() => {
    const nq = q.trim().toLowerCase();
    return pedidos.filter((p) => (!estado || p.estado === estado) && (!servicio || p.servicio === servicio)
      && (!nq || [p.codigo, p.cliente?.nombre, p.cliente?.telefono, p.origen?.titulo, p.destino?.titulo, p.asignado?.conductor].some((x) => x?.toLowerCase().includes(nq))))
      .sort((a, b) => (toDate(b.creado)?.getTime() || 0) - (toDate(a.creado)?.getTime() || 0));
  }, [pedidos, q, estado, servicio]);

  const exportar = () => descargarCSV(`pedidos-mandaditos-${new Date().toISOString().slice(0, 10)}.csv`, [
    ['Código', 'Fecha', 'Cliente', 'Teléfono', 'Servicio', 'Vehículo', 'Recogida', 'Entrega', 'Km', 'Estado', 'Precio $', 'Método', 'Conductor', 'Placa', 'Atendió', 'Calificación'],
    ...lista.map((p) => [p.codigo, fechaHora(p.creado), p.cliente?.nombre, p.cliente?.telefono, SERVICIOS[p.servicio]?.nombre, VEHICULOS[p.vehiculo]?.nombre, p.origen?.dir || p.origen?.titulo,
      p.destino?.dir || p.destino?.titulo || '', p.distKm || '', ESTADOS[p.estado]?.t, p.cotizacion?.monto ?? '', p.cotizacion?.metodo || p.pago, p.asignado?.conductor || '', p.asignado?.placa || '', p.atendidoPor?.nombre || '', p.calificacion || ''])
  ]);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-display text-2xl font-extrabold tracking-tight">Pedidos</h1>
        <span className="rounded-full surface-2 px-3 py-1 text-xs font-semibold text-ink-2">{lista.length} de {pedidos.length} recientes</span>
        <Button size="sm" variant="soft" icon={Download} className="ml-auto" onClick={exportar}>Exportar Excel (CSV)</Button>
      </div>
      <div className="mt-4 grid gap-2 sm:grid-cols-[1fr_auto_auto]">
        <div className="relative"><Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-3" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar código, cliente, dirección, conductor…" className="field h-11 pl-10" /></div>
        <select value={estado} onChange={(e) => setEstado(e.target.value)} className="field h-11 py-0 sm:w-48"><option value="">Todos los estados</option>{Object.entries(ESTADOS).map(([k, v]) => <option key={k} value={k}>{v.t}</option>)}</select>
        <select value={servicio} onChange={(e) => setServicio(e.target.value)} className="field h-11 py-0 sm:w-52"><option value="">Todos los servicios</option>{Object.values(SERVICIOS).map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}</select>
      </div>

      {lista.length === 0 ? <Empty icon={ListChecks} title="Sin resultados" text="Prueba con otros filtros." /> : (
        <>
          {/* Tarjetas en teléfono */}
          <div className="mt-4 space-y-2 lg:hidden">
            {lista.map((p) => (
              <Link key={p.id} to={`/admin/c/${p.id}`} className="flex items-center gap-3 rounded-2xl border border-line surface p-3">
                <span className="grid h-12 w-16 shrink-0 place-items-center rounded-xl surface-2"><VehiculoArt id={p.vehiculo} className="h-10 w-14" /></span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2"><b className="truncate">{p.cliente?.nombre}</b><Badge tone={ESTADOS[p.estado]?.tone} className="shrink-0">{ESTADOS[p.estado]?.t}</Badge></span>
                  <span className="block truncate text-xs text-ink-2">{SERVICIOS[p.servicio]?.nombre} · {p.origen?.titulo}{p.destino ? ` → ${p.destino.titulo}` : ''}</span>
                  <span className="block text-xs text-ink-3">{p.codigo} · {fechaHora(p.creado)}{p.cotizacion ? ` · ${usd(p.cotizacion.monto)}` : ''}</span>
                </span>
              </Link>
            ))}
          </div>
          {/* Tabla en computadora */}
          <div className="mt-4 hidden overflow-hidden rounded-2xl border border-line surface lg:block">
            <table className="w-full text-left text-sm">
              <thead className="surface-2 text-xs uppercase tracking-wide text-ink-3">
                <tr>{['Pedido', 'Cliente', 'Servicio', 'Ruta', 'Estado', 'Precio', 'Conductor'].map((h) => <th key={h} className="px-3 py-3 font-semibold">{h}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {lista.map((p) => (
                  <tr key={p.id} className={cx('cursor-pointer hover:surface-2', p.noLeidoAdmin > 0 && 'font-semibold')} onClick={() => nav(`/admin/c/${p.id}`)}>
                    <td className="px-3 py-2.5"><Link to={`/admin/c/${p.id}`} className="font-semibold text-gold-600" onClick={(e) => e.stopPropagation()}>{p.codigo}</Link><p className="text-xs text-ink-3">{fechaHora(p.creado)}</p></td>
                    <td className="max-w-44 px-3 py-2.5"><p className="truncate">{p.cliente?.nombre}</p><p className="text-xs text-ink-3">{p.cliente?.telefono}</p></td>
                    <td className="px-3 py-2.5"><p>{SERVICIOS[p.servicio]?.nombre}</p><p className="text-xs text-ink-3">{VEHICULOS[p.vehiculo]?.corto}</p></td>
                    <td className="max-w-64 px-3 py-2.5"><p className="truncate">{p.origen?.titulo}</p>{p.destino && <p className="truncate text-xs text-ink-3">→ {p.destino.titulo}</p>}</td>
                    <td className="px-3 py-2.5"><Badge tone={ESTADOS[p.estado]?.tone}>{ESTADOS[p.estado]?.t}</Badge></td>
                    <td className="px-3 py-2.5 font-semibold">{p.cotizacion ? usd(p.cotizacion.monto) : '—'}</td>
                    <td className="max-w-40 truncate px-3 py-2.5">{p.asignado?.conductor || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
