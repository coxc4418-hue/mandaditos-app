import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { Search, MessageCircle, Phone, Ban, CheckCircle2, Users, Download, Package } from 'lucide-react';
import { Avatar, Badge, Button, Empty, Sheet, useAction } from '../../components/ui.jsx';
import { watchClientes, bloquearCliente } from '../../lib/api.js';
import { useAdmin } from './AdminApp.jsx';
import { ESTADOS, SERVICIOS } from '../../lib/servicios.js';
import { fecha, fechaHora, waLink, telLimpio, usd } from '../../lib/format.js';
import { descargarCSV } from './PedidosAdmin.jsx';

export default function Clientes() {
  const [lista, setLista] = useState(null);
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(null);
  const { pedidos } = useAdmin();
  const [run, busy] = useAction();
  useEffect(() => watchClientes(setLista), []);
  const ver = useMemo(() => {
    const nq = q.trim().toLowerCase();
    return (lista || []).filter((c) => !nq || [c.nombre, c.telefono, c.email, c.cedula].some((x) => x?.toLowerCase().includes(nq)));
  }, [lista, q]);
  const deCliente = sel ? pedidos.filter((p) => p.clienteId === sel.id) : [];

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-display text-2xl font-extrabold tracking-tight">Clientes</h1>
        <span className="rounded-full surface-2 px-3 py-1 text-xs font-semibold text-ink-2">{(lista || []).length} registrados</span>
        <Button size="sm" variant="soft" icon={Download} className="ml-auto" onClick={() => descargarCSV('clientes-mandaditos.csv', [['Nombre', 'Teléfono', 'Correo', 'Cédula', 'Pedidos', 'Registro'], ...ver.map((c) => [c.nombre, c.telefono, c.email, c.cedula, c.pedidos || 0, fecha(c.creado)])])}>Exportar</Button>
      </div>
      <div className="relative mt-4"><Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-3" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nombre, teléfono, correo o cédula" className="field h-11 pl-10" /></div>
      {lista === null ? <div className="mt-4 space-y-2">{[1, 2, 3].map((i) => <div key={i} className="skeleton h-16" />)}</div> : ver.length === 0 ? <Empty icon={Users} title="Sin clientes" text="Cuando alguien se registre aparecerá aquí." /> : (
        <div className="mt-4 grid gap-2 md:grid-cols-2 xl:grid-cols-3">
          {ver.map((c) => (
            <button key={c.id} type="button" onClick={() => setSel(c)} className="flex items-center gap-3 rounded-2xl border border-line surface p-3 text-left hover:shadow-md">
              <Avatar name={c.nombre} size={44} />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2"><b className="truncate">{c.nombre}</b>{c.bloqueado && <Badge tone="bad">Bloqueado</Badge>}</span>
                <span className="block truncate text-sm text-ink-2">{c.telefono}</span>
                <span className="block text-xs text-ink-3">{c.pedidos || 0} pedidos · desde {fecha(c.creado)}</span>
              </span>
            </button>
          ))}
        </div>
      )}

      <Sheet open={!!sel} onClose={() => setSel(null)} title={sel?.nombre} wide>
        {sel && (
          <div className="space-y-4">
            <div className="rounded-2xl surface-2 p-4 text-sm">
              <p><b>Teléfono:</b> {sel.telefono}</p>
              <p><b>Correo:</b> {sel.email}</p>
              {sel.cedula && <p><b>Cédula:</b> {sel.cedula}</p>}
              <p><b>Registro:</b> {fechaHora(sel.creado)} · <b>{sel.pedidos || 0}</b> pedidos</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <a href={waLink(sel.telefono, `Hola ${sel.nombre?.split(' ')[0]}, te saludamos de Mandaditos.`)} target="_blank" rel="noreferrer"><Button size="sm" variant="ok" icon={MessageCircle}>WhatsApp</Button></a>
              <a href={`tel:+${telLimpio(sel.telefono)}`}><Button size="sm" variant="soft" icon={Phone}>Llamar</Button></a>
              <Button size="sm" variant={sel.bloqueado ? 'soft' : 'danger'} icon={sel.bloqueado ? CheckCircle2 : Ban} loading={busy}
                onClick={async () => { await run(() => bloquearCliente(sel.id, !sel.bloqueado), sel.bloqueado ? 'Cliente desbloqueado' : 'Cliente bloqueado: no podrá hacer pedidos'); setSel({ ...sel, bloqueado: !sel.bloqueado }); }}>
                {sel.bloqueado ? 'Desbloquear' : 'Bloquear'}
              </Button>
            </div>
            <div>
              <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold"><Package className="size-4" />Pedidos recientes</p>
              {deCliente.length === 0 ? <p className="text-sm text-ink-3">Sin pedidos recientes.</p> : (
                <div className="space-y-1.5">
                  {deCliente.map((p) => (
                    <Link key={p.id} to={`/admin/c/${p.id}`} className="flex items-center gap-2 rounded-xl border border-line p-2.5 text-sm hover:surface-2">
                      <b className="text-gold-600">{p.codigo}</b><span className="truncate">{SERVICIOS[p.servicio]?.nombre}</span>
                      <span className="ml-auto shrink-0 text-xs text-ink-3">{p.cotizacion ? usd(p.cotizacion.monto) : ''}</span>
                      <Badge tone={ESTADOS[p.estado]?.tone} className="shrink-0">{ESTADOS[p.estado]?.t}</Badge>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Sheet>
    </div>
  );
}
