import { useEffect, useState } from 'react';
import { Store, CreditCard, RefreshCw, Calculator, Zap, Users, UserRound, Plus, Trash2, Lock, Save, ShieldCheck, Bell } from 'lucide-react';
import { Button, Field, Toggle, Sheet, Badge, Avatar, Segmented, useAction, useToast, cx } from '../../components/ui.jsx';
import { VehiculoArt } from '../../components/Vehiculos.jsx';
import { useSession } from '../../lib/session.jsx';
import { saveConfig, watchEquipo, crearAsistente, actualizarStaff, cambiarClave } from '../../lib/api.js';
import { fetchTasaBCV, fetchTasaCOP } from '../../lib/bcv.js';
import { cop } from '../../lib/moneda.js';
import { VEHICULOS } from '../../lib/servicios.js';
import { bs, fechaHora } from '../../lib/format.js';
import { sonidoPedido, pedirPermisoNotif } from '../../lib/avisos.js';

function Bloque({ I, titulo, sub, children, className }) {
  return (
    <section className={cx('rounded-3xl border border-line surface p-5', className)}>
      <p className="flex items-center gap-2 font-display text-lg font-bold"><I className="size-5 text-gold-600" />{titulo}</p>
      {sub && <p className="mt-0.5 text-sm text-ink-3">{sub}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

export default function Ajustes() {
  const { config, isAdmin, staff, principal, theme, setTheme } = useSession();
  const [c, setC] = useState(config);
  const [run, busy] = useAction();
  const toast = useToast();
  useEffect(() => { setC(config); }, [config]);
  const set = (k) => (e) => setC({ ...c, [k]: e?.target ? (e.target.type === 'checkbox' ? e.target.checked : e.target.value) : e });
  const setIn = (g, k) => (e) => setC({ ...c, [g]: { ...c[g], [k]: e.target.value } });
  const guardar = (campos) => run(() => saveConfig(Object.fromEntries(campos.map((k) => [k, c[k]]))), 'Ajustes guardados');

  return (
    <div>
      <h1 className="font-display text-2xl font-extrabold tracking-tight">Ajustes</h1>
      {!isAdmin && <p className="mt-2 rounded-2xl bg-sky/10 p-3 text-sm">Eres <b>asistente</b>: puedes ver los ajustes y actualizar las tasas (BCV y pesos). Los demás cambios los hace un administrador.</p>}
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Bloque I={Store} titulo="Negocio" sub="Lo que ven los clientes en la app.">
          <fieldset disabled={!isAdmin} className="space-y-3">
            <Toggle checked={c.abierto} onChange={set('abierto')} label="Atendiendo ahora" desc="Si está apagado, los clientes ven el aviso de fuera de horario (igual pueden pedir)." />
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="WhatsApp del negocio" value={c.whatsapp} onChange={set('whatsapp')} placeholder="0414-0000000" />
              <Field label="Teléfono para llamadas" value={c.telefono} onChange={set('telefono')} placeholder="0248-0000000" />
            </div>
            <Field label="Horario" value={c.horario} onChange={set('horario')} />
            <Field label="Aviso destacado (opcional)" value={c.aviso} onChange={set('aviso')} placeholder="🎉 Delivery gratis este sábado en compras mayores a $20" maxLength={160} />
            <Field as="textarea" label="Dirección" value={c.direccion} onChange={set('direccion')} />
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="RIF" value={c.rif} onChange={set('rif')} />
              <Field label="Instagram (opcional)" value={c.instagram} onChange={set('instagram')} placeholder="@mandaditos" />
            </div>
            {isAdmin && <Button block icon={Save} loading={busy} onClick={() => guardar(['abierto', 'whatsapp', 'telefono', 'horario', 'aviso', 'direccion', 'rif', 'instagram'])}>Guardar negocio</Button>}
          </fieldset>
        </Bloque>

        <Bloque I={CreditCard} titulo="Datos de pago" sub="Se muestran al cliente cuando acepta el precio.">
          <fieldset disabled={!isAdmin} className="space-y-3">
            <p className="text-sm font-semibold">Pago móvil</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Banco" value={c.pagoMovil.banco} onChange={setIn('pagoMovil', 'banco')} placeholder="0102 Banco de Venezuela" />
              <Field label="Teléfono" value={c.pagoMovil.telefono} onChange={setIn('pagoMovil', 'telefono')} placeholder="0414-0000000" />
              <Field label="RIF / Cédula" value={c.pagoMovil.documento} onChange={setIn('pagoMovil', 'documento')} />
              <Field label="Titular" value={c.pagoMovil.titular} onChange={setIn('pagoMovil', 'titular')} />
            </div>
            <p className="pt-2 text-sm font-semibold">Transferencia</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Banco" value={c.transferencia.banco} onChange={setIn('transferencia', 'banco')} />
              <Field label="Número de cuenta" value={c.transferencia.cuenta} onChange={setIn('transferencia', 'cuenta')} />
              <Field label="RIF / Cédula" value={c.transferencia.documento} onChange={setIn('transferencia', 'documento')} />
              <Field label="Titular" value={c.transferencia.titular} onChange={setIn('transferencia', 'titular')} />
            </div>
            <p className="pt-2 text-sm font-semibold">Pagos en pesos colombianos</p>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Banco / billetera" value={c.pagoCOP?.banco || ''} onChange={setIn('pagoCOP', 'banco')} placeholder="Nequi" />
              <Field label="Número" value={c.pagoCOP?.numero || ''} onChange={setIn('pagoCOP', 'numero')} placeholder="300 000 0000" />
              <Field label="Titular" value={c.pagoCOP?.titular || ''} onChange={setIn('pagoCOP', 'titular')} />
            </div>
            <Field as="textarea" label="Otros métodos (Zelle, Binance…)" value={c.otrosPagos} onChange={set('otrosPagos')} placeholder="Binance Pay: correo@… · Zelle: …" />
            {isAdmin && <Button block icon={Save} loading={busy} onClick={() => guardar(['pagoMovil', 'transferencia', 'pagoCOP', 'otrosPagos'])}>Guardar pagos</Button>}
          </fieldset>
        </Bloque>

        <Bloque I={RefreshCw} titulo="Tasa BCV" sub="Se actualiza sola cada 6 horas al abrir el panel.">
          <p className="font-display text-3xl font-extrabold">{c.tasaBCV > 0 ? bs(c.tasaBCV) : '—'} <span className="text-base font-semibold text-ink-3">por dólar</span></p>
          <p className="text-xs text-ink-3">{config.tasaFecha ? `Actualizada ${fechaHora(config.tasaFecha)} · ${config.tasaFuente || 'manual'}` : 'Sin actualizar'}</p>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <Button variant="soft" icon={RefreshCw} loading={busy} onClick={() => run(async () => { const r = await fetchTasaBCV(); await saveConfig({ tasaBCV: Math.round(r.tasa * 100) / 100, tasaFecha: new Date(), tasaFuente: r.fuente }); }, 'Tasa actualizada')}>Consultar BCV ahora</Button>
            <div className="flex flex-1 gap-2">
              <input type="number" step="0.01" min="0" value={c.tasaBCV || ''} onChange={(e) => setC({ ...c, tasaBCV: Number(e.target.value) })} className="field h-12" placeholder="Manual" />
              <Button variant="dark" loading={busy} onClick={() => run(() => saveConfig({ tasaBCV: Number(c.tasaBCV) || 0, tasaFecha: new Date(), tasaFuente: 'manual' }), 'Tasa guardada')}>Guardar</Button>
            </div>
          </div>
        </Bloque>

        <Bloque I={RefreshCw} titulo="Tasa del peso colombiano" sub="Pesos (COP) por cada dólar. Con el pago en pesos el precio se convierte con esta tasa y se redondea a 100 COP.">
          <p className="font-display text-3xl font-extrabold" data-tasa-cop>{c.tasaCOP > 0 ? cop(c.tasaCOP) : '—'} <span className="text-base font-semibold text-ink-3">por dólar</span></p>
          <p className="text-xs text-ink-3">{config.tasaCOPFecha ? `Actualizada ${fechaHora(config.tasaCOPFecha)} · ${config.tasaCOPFuente || 'manual'}` : 'Sin actualizar'}</p>
          <div className="mt-3"><Toggle checked={c.tasaCOPAuto !== false} onChange={(v) => { const auto = v?.target ? v.target.checked : v; setC({ ...c, tasaCOPAuto: auto }); run(() => saveConfig({ tasaCOPAuto: auto }), auto ? 'Tasa automática activada' : 'Tasa manual: no se actualizará sola'); }}
            label="Actualizar sola cada 6 horas" desc="Apágalo si en Puerto Ayacucho usan otra tasa para el peso y quieres fijarla a mano." /></div>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <Button variant="soft" icon={RefreshCw} loading={busy} onClick={() => run(async () => { const r = await fetchTasaCOP(); await saveConfig({ tasaCOP: Math.round(r.tasa), tasaCOPFecha: new Date(), tasaCOPFuente: r.fuente }); }, 'Tasa del peso actualizada')}>Consultar ahora</Button>
            <div className="flex flex-1 gap-2">
              <input type="number" step="1" min="0" value={c.tasaCOP || ''} onChange={(e) => setC({ ...c, tasaCOP: Number(e.target.value) })} className="field h-12" placeholder="Manual" data-tasa-cop-input />
              <Button variant="dark" loading={busy} data-guardar-tasa-cop onClick={() => run(() => saveConfig({ tasaCOP: Math.round(Number(c.tasaCOP) || 0), tasaCOPFecha: new Date(), tasaCOPFuente: 'manual', tasaCOPAuto: false }), 'Tasa guardada (manual)')}>Guardar</Button>
            </div>
          </div>
        </Bloque>

        <Bloque I={Zap} titulo="Respuestas rápidas" sub="Atajos del chat (botón ⚡ junto al campo de texto).">
          <fieldset disabled={!isAdmin} className="space-y-2">
            {c.respuestas.map((r, i) => (
              <div key={i} className="flex gap-2">
                <input value={r} onChange={(e) => setC({ ...c, respuestas: c.respuestas.map((x, j) => (j === i ? e.target.value : x)) })} className="field h-11 py-2 text-sm" maxLength={300} />
                {isAdmin && <button type="button" onClick={() => setC({ ...c, respuestas: c.respuestas.filter((_, j) => j !== i) })} className="grid size-11 shrink-0 place-items-center rounded-xl surface-2 text-red-600" aria-label="Quitar"><Trash2 className="size-4" /></button>}
              </div>
            ))}
            {isAdmin && (
              <div className="flex gap-2 pt-1">
                <Button variant="soft" size="sm" icon={Plus} onClick={() => setC({ ...c, respuestas: [...c.respuestas, ''] })}>Agregar</Button>
                <Button size="sm" icon={Save} loading={busy} className="ml-auto" onClick={() => { setC({ ...c, respuestas: c.respuestas.filter((x) => x.trim()) }); run(() => saveConfig({ respuestas: c.respuestas.map((x) => x.trim()).filter(Boolean) }), 'Respuestas guardadas'); }}>Guardar</Button>
              </div>
            )}
          </fieldset>
        </Bloque>

        <Bloque I={Calculator} titulo="Tarifas de referencia" sub="Solo para la asistente: calcula un precio sugerido (base + $ por km, con un mínimo). El precio final lo decides tú en cada cotización." className="lg:col-span-2">
          <fieldset disabled={!isAdmin}>
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
              {Object.values(VEHICULOS).map((v) => {
                const t = c.tarifas[v.id] || {};
                const upd = (k) => (e) => setC({ ...c, tarifas: { ...c.tarifas, [v.id]: { ...t, [k]: Number(e.target.value) } } });
                return (
                  <div key={v.id} className="rounded-2xl surface-2 p-3">
                    <div className="flex items-center gap-2"><VehiculoArt id={v.id} className="h-9 w-14 shrink-0" /><b className="text-sm">{v.nombre}</b></div>
                    <div className="mt-2 grid grid-cols-3 gap-1.5">
                      {[['base', 'Base $'], ['km', '$/km'], ['minimo', 'Mín. $']].map(([k, l]) => (
                        <label key={k} className="block"><span className="text-[11px] text-ink-3">{l}</span><input type="number" step="0.05" min="0" value={t[k] ?? ''} onChange={upd(k)} className="field h-10 px-2 py-1 text-sm" /></label>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
            {isAdmin && <Button className="mt-3" icon={Save} loading={busy} onClick={() => guardar(['tarifas'])}>Guardar tarifas</Button>}
          </fieldset>
        </Bloque>

        {isAdmin && <Equipo principal={principal} yo={staff} />}

        <Bloque I={UserRound} titulo="Mi cuenta" sub={`${staff.nombre} · ${staff.email}`}>
          <div className="space-y-3">
            <Segmented value={theme} onChange={setTheme} options={[{ value: 'light', label: '☀️ Claro' }, { value: 'dark', label: '🌙 Oscuro' }, { value: 'system', label: 'Automático' }]} />
            <Button variant="soft" block icon={Bell} onClick={async () => { const r = await pedirPermisoNotif(); sonidoPedido(); toast(r === 'granted' ? 'Notificaciones activas. Así suena un pedido nuevo.' : 'Permite las notificaciones en el navegador', r === 'granted' ? 'ok' : 'bad'); }}>Probar sonido y notificaciones</Button>
            <CambiarClave />
          </div>
        </Bloque>
      </div>
    </div>
  );
}

function CambiarClave() {
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ actual: '', nueva: '' });
  const [run, busy] = useAction();
  return (
    <>
      <Button variant="soft" block icon={Lock} onClick={() => setOpen(true)}>Cambiar mi contraseña</Button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Cambiar contraseña">
        <div className="space-y-3">
          <Field label="Contraseña actual" type="password" value={f.actual} onChange={(e) => setF({ ...f, actual: e.target.value })} />
          <Field label="Nueva contraseña" type="password" value={f.nueva} onChange={(e) => setF({ ...f, nueva: e.target.value })} />
          <Button block loading={busy} onClick={async () => { const ok = await run(async () => { if (f.nueva.length < 6) throw new Error('Mínimo 6 caracteres'); await cambiarClave(f.actual, f.nueva); return true; }, 'Contraseña actualizada'); if (ok) { setOpen(false); setF({ actual: '', nueva: '' }); } }}>Guardar</Button>
        </div>
      </Sheet>
    </>
  );
}

function Equipo({ yo }) {
  const [lista, setLista] = useState([]);
  const [nuevo, setNuevo] = useState(null);
  const [run, busy] = useAction();
  const toast = useToast();
  useEffect(() => watchEquipo(setLista), []);
  return (
    <Bloque I={Users} titulo="Equipo" sub="Asistentes que atienden los chats. Cada una entra con su correo en /admin.">
      <div className="space-y-2">
        <div className="flex items-center gap-3 rounded-2xl surface-2 p-3">
          <Avatar name="Administración" size={40} />
          <div className="min-w-0 flex-1"><p className="truncate font-semibold">Administrador principal</p><p className="truncate text-xs text-ink-3">admin@mandaditos.app</p></div>
          <Badge tone="sky"><ShieldCheck className="size-3" />Admin</Badge>
        </div>
        {lista.map((m) => (
          <div key={m.id} className={cx('flex items-center gap-3 rounded-2xl surface-2 p-3', m.activo === false && 'opacity-60')}>
            <Avatar name={m.nombre} size={40} />
            <div className="min-w-0 flex-1"><p className="truncate font-semibold">{m.nombre}{m.id === yo.uid ? ' (tú)' : ''}</p><p className="truncate text-xs text-ink-3">{m.email}</p></div>
            <select value={m.rol} onChange={(e) => run(() => actualizarStaff(m.id, { rol: e.target.value }), 'Rol actualizado')} className="field h-9 w-32 px-2 py-0 text-sm" disabled={m.id === yo.uid}>
              <option value="asistente">Asistente</option><option value="admin">Admin</option>
            </select>
            <button type="button" disabled={m.id === yo.uid} onClick={() => run(() => actualizarStaff(m.id, { activo: m.activo === false }), m.activo === false ? 'Acceso activado' : 'Acceso desactivado')}
              className={cx('rounded-xl px-2.5 py-1.5 text-xs font-bold', m.activo === false ? 'bg-ok/15 text-emerald-600' : 'bg-bad/15 text-red-600')}>{m.activo === false ? 'Activar' : 'Desactivar'}</button>
          </div>
        ))}
        <Button variant="soft" block icon={Plus} onClick={() => setNuevo({ nombre: '', email: '', pass: '', rol: 'asistente' })}>Agregar asistente</Button>
      </div>
      <Sheet open={!!nuevo} onClose={() => setNuevo(null)} title="Nueva asistente">
        {nuevo && (
          <div className="space-y-3">
            <Field label="Nombre" value={nuevo.nombre} onChange={(e) => setNuevo({ ...nuevo, nombre: e.target.value })} placeholder="Ana" />
            <Field label="Correo para entrar" type="email" value={nuevo.email} onChange={(e) => setNuevo({ ...nuevo, email: e.target.value })} placeholder="ana@mandaditos.app" />
            <Field label="Contraseña" value={nuevo.pass} onChange={(e) => setNuevo({ ...nuevo, pass: e.target.value })} placeholder="Mínimo 6 caracteres" />
            <Segmented value={nuevo.rol} onChange={(v) => setNuevo({ ...nuevo, rol: v })} options={[{ value: 'asistente', label: 'Asistente' }, { value: 'admin', label: 'Administradora' }]} />
            <p className="text-xs text-ink-3">Asistente: chats, cotizaciones, asignaciones, clientes, conductores y reportes. Administradora: además ajustes y equipo.</p>
            <Button block loading={busy} onClick={async () => {
              if (nuevo.nombre.trim().length < 2 || !nuevo.email.includes('@') || nuevo.pass.length < 6) { toast('Completa nombre, correo y contraseña (6+)', 'bad'); return; }
              const ok = await run(async () => { await crearAsistente(nuevo); return true; }, `Cuenta creada: ${nuevo.email}`);
              if (ok) setNuevo(null);
            }}>Crear cuenta</Button>
          </div>
        )}
      </Sheet>
    </Bloque>
  );
}
