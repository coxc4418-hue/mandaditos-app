import { useState } from 'react';
import { Link } from 'react-router';
import { User, Phone, IdCard, Mail, LogOut, Lock, Trash2, Home as HomeIcon, Briefcase, Star, MapPin, MessageCircle, Download, Bell, ShieldCheck } from 'lucide-react';
import ClienteShell from '../../components/ClienteShell.jsx';
import { Button, Field, Segmented, Avatar, Sheet, useAction, useToast } from '../../components/ui.jsx';
import { useSession } from '../../lib/session.jsx';
import { updateUser, logout, cambiarClave } from '../../lib/api.js';
import { waLink } from '../../lib/format.js';
import { usePuedeInstalar, instalarApp } from '../../lib/pwa.js';
import { pedirPermisoNotif, notifDisponibles, notifPermitidas } from '../../lib/avisos.js';

const ICON = { casa: HomeIcon, trabajo: Briefcase };

export default function Perfil() {
  const { user, profile, theme, setTheme, config, isStaff } = useSession();
  const [f, setF] = useState({ nombre: profile.nombre || '', telefono: profile.telefono || '', cedula: profile.cedula || '' });
  const [clave, setClave] = useState(false);
  const [c, setC] = useState({ actual: '', nueva: '' });
  const [notif, setNotif] = useState(notifPermitidas());
  const [run, busy] = useAction();
  const toast = useToast();
  const puede = usePuedeInstalar();
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const cambios = f.nombre !== profile.nombre || f.telefono !== profile.telefono || f.cedula !== (profile.cedula || '');

  return (
    <ClienteShell>
      <div className="space-y-5 px-4 pt-5">
        <div className="flex items-center gap-4 rounded-3xl navy-grad p-5 text-white">
          <Avatar name={profile.nombre} size={60} />
          <div className="min-w-0">
            <p className="truncate font-display text-xl font-bold">{profile.nombre}</p>
            <p className="truncate text-sm text-white/70">{user.email}</p>
            <p className="text-xs text-white/50">{profile.pedidos || 0} pedido{profile.pedidos === 1 ? '' : 's'} con Mandaditos</p>
          </div>
        </div>

        <section className="card space-y-4 p-5">
          <p className="font-display text-lg font-bold">Mis datos</p>
          <Field label="Nombre y apellido" icon={User} value={f.nombre} onChange={set('nombre')} maxLength={80} />
          <Field label="Teléfono (WhatsApp)" icon={Phone} type="tel" value={f.telefono} onChange={set('telefono')} maxLength={30} />
          <Field label="Cédula" icon={IdCard} value={f.cedula} onChange={set('cedula')} maxLength={20} />
          <Field label="Correo" icon={Mail} value={user.email} disabled />
          <Button block disabled={!cambios} loading={busy} onClick={() => run(async () => {
            if (f.nombre.trim().length < 2) throw new Error('Escribe tu nombre');
            if (f.telefono.replace(/\D/g, '').length < 10) throw new Error('Teléfono no válido');
            await updateUser(user.uid, { nombre: f.nombre.trim(), telefono: f.telefono.trim(), cedula: f.cedula.trim() });
          }, 'Datos actualizados')}>Guardar cambios</Button>
        </section>

        <section className="card p-5">
          <p className="font-display text-lg font-bold">Mis lugares</p>
          {(profile.favoritos || []).length === 0 ? (
            <p className="mt-2 text-sm text-ink-3">Al hacer un pedido toca la ⭐ junto a una dirección para guardarla (Casa, Trabajo…).</p>
          ) : (
            <ul className="mt-2 divide-y divide-[var(--line)]">
              {profile.favoritos.map((x) => {
                const I = ICON[x.tipo] || Star;
                return (
                  <li key={x.nombre} className="flex items-center gap-3 py-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-gold-500/15 text-gold-600"><I className="size-[18px]" /></span>
                    <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{x.nombre}</span><span className="block truncate text-xs text-ink-3">{x.dir}</span></span>
                    <button type="button" onClick={() => run(() => updateUser(user.uid, { favoritos: profile.favoritos.filter((y) => y.nombre !== x.nombre) }), 'Lugar eliminado')}
                      className="grid size-10 place-items-center rounded-full text-ink-3 hover:surface-2" aria-label="Eliminar"><Trash2 className="size-4" /></button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="card space-y-4 p-5">
          <p className="font-display text-lg font-bold">Preferencias</p>
          <Segmented value={theme} onChange={setTheme} options={[{ value: 'light', label: '☀️ Claro' }, { value: 'dark', label: '🌙 Oscuro' }, { value: 'system', label: 'Automático' }]} />
          {notifDisponibles() && (
            <Button variant="soft" block icon={Bell} disabled={notif} onClick={async () => { const r = await pedirPermisoNotif(); setNotif(r === 'granted'); toast(r === 'granted' ? 'Avisos activados' : 'Actívalos desde los ajustes del navegador', r === 'granted' ? 'ok' : 'bad'); }}>
              {notif ? 'Avisos activados' : 'Activar avisos'}
            </Button>
          )}
          {puede && <Button variant="soft" block icon={Download} onClick={instalarApp}>Instalar la app en este teléfono</Button>}
          <Button variant="soft" block icon={Lock} onClick={() => setClave(true)}>Cambiar contraseña</Button>
        </section>

        <section className="card p-5">
          <p className="font-display text-lg font-bold">Mandaditos</p>
          <p className="mt-2 flex gap-2 text-sm text-ink-2"><MapPin className="mt-0.5 size-4 shrink-0 text-gold-600" />{config.direccion}</p>
          <p className="mt-1 text-sm text-ink-3">{config.horario} · RIF {config.rif}</p>
          {config.whatsapp && <a href={waLink(config.whatsapp, 'Hola Mandaditos')} target="_blank" rel="noreferrer" className="mt-3 inline-block"><Button variant="ok" size="sm" icon={MessageCircle}>Escríbenos por WhatsApp</Button></a>}
        </section>

        {isStaff && <Link to="/admin" className="block"><Button variant="dark" block icon={ShieldCheck}>Ir al panel del equipo</Button></Link>}
        <Button variant="ghost" block icon={LogOut} className="text-red-600 dark:text-red-400" onClick={logout}>Cerrar sesión</Button>
        <p className="pb-4 text-center text-xs text-ink-3">Mandaditos v1.0 · Puerto Ayacucho, Amazonas 🇻🇪</p>
      </div>

      <Sheet open={clave} onClose={() => setClave(false)} title="Cambiar contraseña">
        <div className="space-y-3">
          <Field label="Contraseña actual" type="password" value={c.actual} onChange={(e) => setC({ ...c, actual: e.target.value })} />
          <Field label="Nueva contraseña" type="password" value={c.nueva} onChange={(e) => setC({ ...c, nueva: e.target.value })} minLength={6} />
          <Button block loading={busy} onClick={async () => {
            const ok = await run(async () => { if (c.nueva.length < 6) throw new Error('Mínimo 6 caracteres'); await cambiarClave(c.actual, c.nueva); return true; }, 'Contraseña actualizada');
            if (ok) { setClave(false); setC({ actual: '', nueva: '' }); }
          }}>Guardar</Button>
        </div>
      </Sheet>
    </ClienteShell>
  );
}
