import { useEffect, useMemo, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Package, CheckCircle2, XCircle, DollarSign, Receipt, Star, Timer, Download } from 'lucide-react';
import { Segmented, Button, cx } from '../../components/ui.jsx';
import { pedidosDesde } from '../../lib/api.js';
import { useSession } from '../../lib/session.jsx';
import { SERVICIOS, VEHICULOS, ESTADOS } from '../../lib/servicios.js';
import { usd, bs, num, toDate, fecha } from '../../lib/format.js';
import { descargarCSV } from './PedidosAdmin.jsx';

const RANGOS = [{ value: 'hoy', label: 'Hoy' }, { value: '7', label: '7 días' }, { value: '30', label: '30 días' }, { value: 'mes', label: 'Este mes' }];

function desde(r) {
  const d = new Date(); d.setHours(0, 0, 0, 0);
  if (r === '7') d.setDate(d.getDate() - 6);
  if (r === '30') d.setDate(d.getDate() - 29);
  if (r === 'mes') d.setDate(1);
  return d;
}

function Tile({ I, t, v, s, tone = 'gold' }) {
  return (
    <div className="rounded-3xl border border-line surface p-4">
      <span className={cx('grid size-10 place-items-center rounded-2xl', tone === 'ok' ? 'bg-ok/15 text-emerald-600' : tone === 'bad' ? 'bg-bad/15 text-red-600' : tone === 'sky' ? 'bg-sky/15 text-sky' : 'bg-gold-500/15 text-gold-600')}><I className="size-5" /></span>
      <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-ink-3">{t}</p>
      <p className="font-display text-2xl font-extrabold tracking-tight">{v}</p>
      {s && <p className="text-xs text-ink-3">{s}</p>}
    </div>
  );
}

function Grafico({ titulo, data, valor = 'n', fmt = (x) => x, alto = 240 }) {
  const { dark } = useSession();
  const eje = dark ? '#7182ab' : '#7d88a6';
  return (
    <div className="rounded-3xl border border-line surface p-4">
      <p className="mb-3 font-display font-bold">{titulo}</p>
      {data.every((d) => !d[valor]) ? <p className="py-10 text-center text-sm text-ink-3">Sin datos en este periodo</p> : (
        <div style={{ height: alto }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 4, right: 4, left: -18, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke={dark ? '#1c2f5a' : '#e6eaf3'} />
              <XAxis dataKey="k" tick={{ fill: eje, fontSize: 11 }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
              <YAxis tick={{ fill: eje, fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip cursor={{ fill: dark ? '#ffffff10' : '#07143010' }} formatter={(x) => [fmt(x), titulo]}
                contentStyle={{ background: dark ? '#0b1834' : '#fff', border: `1px solid ${dark ? '#1c2f5a' : '#dfe4ef'}`, borderRadius: 12, fontSize: 13 }} labelStyle={{ fontWeight: 700 }} />
              <Bar dataKey={valor} fill="#ff8a00" radius={[4, 4, 0, 0]} maxBarSize={36} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

export default function Reportes() {
  const { config } = useSession();
  const [rango, setRango] = useState('7');
  const [lista, setLista] = useState(null);
  useEffect(() => { setLista(null); pedidosDesde(desde(rango)).then(setLista).catch(() => setLista([])); }, [rango]);

  const r = useMemo(() => {
    if (!lista) return null;
    const comp = lista.filter((p) => p.estado === 'completado');
    const canc = lista.filter((p) => p.estado === 'cancelado');
    const ingresos = comp.reduce((t, p) => t + (Number(p.cotizacion?.monto) || 0), 0);
    const cal = lista.filter((p) => p.calificacion);
    const resp = lista.map((p) => {
      const at = (p.historial || []).find((h) => h.e === 'en_atencion' || h.e === 'cotizado')?.at;
      const c = toDate(p.creado); const a = toDate(at);
      return c && a ? (a - c) / 60000 : null;
    }).filter((x) => x != null && x >= 0);
    // por día
    const dias = [];
    const d0 = desde(rango);
    for (let d = new Date(d0); d <= new Date(); d.setDate(d.getDate() + 1)) dias.push(new Date(d));
    const porDia = (rango === 'hoy'
      ? Array.from({ length: 24 }, (_, h) => ({ k: `${h}h`, n: lista.filter((p) => toDate(p.creado)?.getHours() === h).length }))
      : dias.map((d) => ({ k: fecha(d, { day: 'numeric', month: 'short' }), n: lista.filter((p) => toDate(p.creado)?.toDateString() === d.toDateString()).length })));
    const por = (campo, cat) => Object.values(cat).map((x) => ({ k: x.corto || x.nombre, n: lista.filter((p) => p[campo] === x.id).length })).sort((a, b) => b.n - a.n);
    const ingresoServ = Object.values(SERVICIOS).map((x) => ({ k: x.nombre, n: Math.round(comp.filter((p) => p.servicio === x.id).reduce((t, p) => t + (Number(p.cotizacion?.monto) || 0), 0) * 100) / 100 })).sort((a, b) => b.n - a.n);
    const porEstado = Object.entries(ESTADOS).map(([k, v]) => ({ k: v.t, n: lista.filter((p) => p.estado === k).length }));
    return { comp, canc, ingresos, cal, resp, porDia, porServ: por('servicio', SERVICIOS), porVeh: por('vehiculo', VEHICULOS), ingresoServ, porEstado };
  }, [lista, rango]);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-display text-2xl font-extrabold tracking-tight">Reportes</h1>
        <Segmented className="w-full sm:ml-auto sm:w-auto" value={rango} onChange={setRango} options={RANGOS} />
      </div>
      {!r ? <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">{[1, 2, 3, 4].map((i) => <div key={i} className="skeleton h-32" />)}</div> : (
        <>
          <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Tile I={Package} t="Solicitudes" v={num(lista.length, 0)} s={`${num(r.comp.length, 0)} completadas`} />
            <Tile I={DollarSign} t="Ingresos" v={usd(r.ingresos)} s={config.tasaBCV ? bs(r.ingresos * config.tasaBCV) : 'Pedidos completados'} tone="ok" />
            <Tile I={Receipt} t="Ticket promedio" v={usd(r.comp.length ? r.ingresos / r.comp.length : 0)} s="Por servicio completado" tone="sky" />
            <Tile I={Timer} t="Primera respuesta" v={r.resp.length ? `${num(r.resp.reduce((a, b) => a + b, 0) / r.resp.length, 0)} min` : '—'} s="Promedio de la asistente" tone="sky" />
            <Tile I={CheckCircle2} t="Completados" v={num(r.comp.length, 0)} s={lista.length ? `${num((r.comp.length / lista.length) * 100, 0)} % del total` : ''} tone="ok" />
            <Tile I={XCircle} t="Cancelados" v={num(r.canc.length, 0)} s={lista.length ? `${num((r.canc.length / lista.length) * 100, 0)} % del total` : ''} tone="bad" />
            <Tile I={Star} t="Calificación" v={r.cal.length ? `${num(r.cal.reduce((t, p) => t + p.calificacion, 0) / r.cal.length, 1)} ★` : '—'} s={`${r.cal.length} opiniones`} />
            <Tile I={Package} t="En curso" v={num(lista.filter((p) => !['completado', 'cancelado'].includes(p.estado)).length, 0)} s="Del periodo" />
          </div>
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <Grafico titulo={rango === 'hoy' ? 'Solicitudes por hora' : 'Solicitudes por día'} data={r.porDia} />
            <Grafico titulo="Ingresos por servicio ($)" data={r.ingresoServ} fmt={usd} />
            <Grafico titulo="Solicitudes por servicio" data={r.porServ} />
            <Grafico titulo="Solicitudes por vehículo" data={r.porVeh} />
          </div>
          <div className="mt-4 overflow-hidden rounded-3xl border border-line surface">
            <div className="flex items-center gap-2 p-4"><p className="font-display font-bold">Detalle por estado</p>
              <Button size="sm" variant="soft" icon={Download} className="ml-auto" onClick={() => descargarCSV(`reporte-mandaditos-${rango}.csv`, [['Estado', 'Cantidad'], ...r.porEstado.map((x) => [x.k, x.n]), [], ['Servicio', 'Solicitudes'], ...r.porServ.map((x) => [x.k, x.n]), [], ['Ingresos $', r.ingresos]])}>Exportar</Button>
            </div>
            <table className="w-full text-sm"><tbody className="divide-y divide-[var(--line)]">
              {r.porEstado.map((x) => <tr key={x.k}><td className="px-4 py-2.5">{x.k}</td><td className="px-4 py-2.5 text-right font-semibold">{x.n}</td></tr>)}
            </tbody></table>
          </div>
        </>
      )}
    </div>
  );
}
