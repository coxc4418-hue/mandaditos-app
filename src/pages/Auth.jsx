import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { motion } from 'motion/react';
import { Mail, Lock, User, Phone, Eye, EyeOff, ArrowLeft, IdCard, ShieldCheck, Truck } from 'lucide-react';
import { Logo, Button, Field, useAction, cx } from '../components/ui.jsx';
import { login, register, resetPassword, logout, guardarPerfil } from '../lib/api.js';
import { useSession } from '../lib/session.jsx';
import { auth } from '../lib/firebase.js';
import { IS_ADMIN_APP, IS_DRIVER_APP, IS_CLIENT_APP } from '../lib/native.js';

function Shell({ title, subtitle, children, back = '/', badge }) {
  return (
    <div className="min-h-full bg-app lg:grid lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden navy-grad lg:flex lg:flex-col lg:items-center lg:justify-center lg:p-12">
        <div className="pointer-events-none absolute -left-24 top-1/3 size-96 rounded-full bg-gold-500/25 blur-3xl" />
        <div className="pointer-events-none absolute -right-20 bottom-0 size-80 rounded-full bg-sky/20 blur-3xl" />
        <Logo full size={460} className="relative max-w-full drop-shadow-[0_20px_40px_rgba(0,0,0,.45)]" />
        <p className="relative mt-6 max-w-md text-center font-display text-2xl font-bold text-white">¡Tus mandados en buenas manos!</p>
        <p className="relative mt-2 max-w-sm text-center text-white/65">Compras, envíos, carga y viajes especiales en Puerto Ayacucho y todo el estado Amazonas.</p>
      </aside>
      <div className="mx-auto flex min-h-full w-full max-w-md flex-col px-5 pb-10 pt-[max(env(safe-area-inset-top),12px)]">
        <div className="flex h-14 shrink-0 items-center justify-between">
          {back ? <Link to={back} className="grid size-11 place-items-center rounded-full surface-2" aria-label="Volver"><ArrowLeft className="size-5" /></Link> : <span className="size-11" />}
          <span className="size-11" />
        </div>
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="my-auto w-full py-4">
          <div className="mb-6 flex justify-center lg:hidden">
            <div className="rounded-[28px] navy-grad px-5 py-3 shadow-[0_18px_40px_-18px_#071430]"><Logo full size={220} /></div>
          </div>
          {badge}
          <h1 className="text-center font-display text-[clamp(1.6rem,6vw,2rem)] font-extrabold tracking-tight lg:text-left">{title}</h1>
          {subtitle && <p className="mt-2 text-center text-[15px] text-ink-2 lg:text-left">{subtitle}</p>}
          <div className="mt-7">{children}</div>
        </motion.div>
      </div>
    </div>
  );
}

function PassField(p) {
  const [show, setShow] = useState(false);
  return (
    <Field {...p} type={show ? 'text' : 'password'} icon={Lock}
      right={<button type="button" onClick={() => setShow(!show)} className="grid size-10 place-items-center text-ink-3" aria-label="Mostrar contraseña">{show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button>} />
  );
}

function useRedirectWhenReady() {
  const s = useSession();
  const nav = useNavigate();
  const [sp] = useSearchParams();
  useEffect(() => {
    if (s.loading || !s.user) return;
    const next = sp.get('next');
    if (s.conductor) { nav(s.isConductor ? '/conductor' : '/', { replace: true }); return; }
    if (s.isStaff && (!s.profile || IS_ADMIN_APP || next?.startsWith('/admin'))) nav(next?.startsWith('/admin') ? next : '/admin', { replace: true });
    else if (s.profile) nav(next && next !== '/' ? next : '/', { replace: true });
  }, [s.loading, s.user, s.profile, s.isStaff, s.conductor]); // eslint-disable-line react-hooks/exhaustive-deps
}

export function Login() {
  const [sp] = useSearchParams();
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [run, busy] = useAction();
  useRedirectWhenReady();
  const admin = IS_ADMIN_APP || sp.get('next')?.startsWith('/admin');
  const conductor = IS_DRIVER_APP || (!IS_CLIENT_APP && (sp.get('next')?.startsWith('/conductor') || sp.get('modo') === 'conductor'));
  if (conductor) {
    return (
      <Shell back={IS_DRIVER_APP ? null : '/entrar'} title="Conductores" subtitle="Entra con tu cédula y la contraseña que te dio Mandaditos."
        badge={<div className="mb-3 flex justify-center lg:justify-start"><span className="inline-flex items-center gap-1.5 rounded-full bg-gold-500/15 px-3 py-1 text-xs font-semibold text-gold-700 dark:text-gold-400"><Truck className="size-3.5" />Acceso de conductores</span></div>}>
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); run(() => login(email, pass)); }}>
          <Field label="Cédula" icon={IdCard} inputMode="text" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="V-12345678" name="email" />
          <PassField label="Contraseña" autoComplete="current-password" required value={pass} onChange={(e) => setPass(e.target.value)} placeholder="••••••••" name="password" />
          <Button block size="lg" loading={busy} type="submit">Entrar</Button>
        </form>
        <p className="mt-6 text-center text-sm text-ink-3">¿Olvidaste tu contraseña? Pídele a la oficina una nueva.</p>
      </Shell>
    );
  }
  if (admin) {
    return (
      <Shell back={IS_ADMIN_APP ? null : '/'} title="Panel de Mandaditos" subtitle="Acceso para administración y asistentes."
        badge={<div className="mb-3 flex justify-center lg:justify-start"><span className="inline-flex items-center gap-1.5 rounded-full bg-sky/15 px-3 py-1 text-xs font-semibold text-sky"><ShieldCheck className="size-3.5" />Equipo Mandaditos</span></div>}>
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); run(() => login(email, pass)); }}>
          <Field label="Correo" icon={Mail} type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="correo@mandaditos.app" name="email" />
          <PassField label="Contraseña" autoComplete="current-password" required value={pass} onChange={(e) => setPass(e.target.value)} placeholder="••••••••" name="password" />
          <Button block size="lg" loading={busy} type="submit">Entrar al panel</Button>
        </form>
      </Shell>
    );
  }
  return (
    <Shell title="¡Qué bueno verte!" subtitle="Inicia sesión para pedir tu mandadito.">
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); run(() => login(email, pass)); }}>
        <Field label="Correo" icon={Mail} type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tucorreo@gmail.com" name="email" />
        <PassField label="Contraseña" autoComplete="current-password" required value={pass} onChange={(e) => setPass(e.target.value)} placeholder="••••••••" name="password" />
        <div className="text-right"><Link to="/recuperar" className="text-sm font-semibold text-gold-600">¿Olvidaste tu contraseña?</Link></div>
        <Button block size="lg" loading={busy} type="submit">Entrar</Button>
      </form>
      <p className="mt-8 text-center text-sm text-ink-2">¿No tienes cuenta? <Link to={`/registro${sp.get('next') ? `?next=${encodeURIComponent(sp.get('next'))}` : ''}`} className="font-bold text-gold-600">Regístrate gratis</Link></p>
      {!IS_CLIENT_APP && <Link to="/entrar?modo=conductor" className="mt-4 flex items-center justify-center gap-2 rounded-2xl border border-line py-3 text-sm font-semibold text-ink-2" data-acceso-conductor><Truck className="size-4 text-gold-600" />Soy conductor de Mandaditos</Link>}
    </Shell>
  );
}

export function Register() {
  const [sp] = useSearchParams();
  const s = useSession();
  const completar = sp.get('completar') === '1' && !!s.user;
  const [f, setF] = useState({ nombre: '', telefono: '', cedula: '', email: '', pass: '' });
  const [terms, setTerms] = useState(true);
  const [run, busy] = useAction();
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  useRedirectWhenReady();

  const submit = (e) => {
    e.preventDefault();
    run(async () => {
      if (f.nombre.trim().length < 2) throw new Error('Escribe tu nombre y apellido');
      if (f.telefono.replace(/\D/g, '').length < 10) throw new Error('Escribe un teléfono válido, ej. 0412-1234567');
      if (!terms) throw new Error('Debes aceptar los términos de uso');
      if (completar) {
        await guardarPerfil(auth.currentUser.uid, { nombre: f.nombre.trim(), telefono: f.telefono.trim(), email: auth.currentUser.email, cedula: f.cedula.trim() });
      } else {
        await register(f);
      }
    });
  };

  return (
    <Shell back={completar ? null : '/'} title={completar ? 'Completa tu perfil' : 'Crea tu cuenta'} subtitle="Solo te toma un minuto. Así la asistente sabe a quién atender.">
      <form className="space-y-4" onSubmit={submit}>
        <Field label="Nombre y apellido" icon={User} required value={f.nombre} onChange={set('nombre')} placeholder="María Pérez" autoComplete="name" name="nombre" />
        <Field label="Teléfono (WhatsApp)" icon={Phone} type="tel" required value={f.telefono} onChange={set('telefono')} placeholder="0412-1234567" autoComplete="tel" name="telefono" />
        <Field label="Cédula (opcional)" icon={IdCard} value={f.cedula} onChange={set('cedula')} placeholder="V-12345678" name="cedula" />
        {!completar && <>
          <Field label="Correo" icon={Mail} type="email" required value={f.email} onChange={set('email')} placeholder="tucorreo@gmail.com" autoComplete="email" name="email" />
          <PassField label="Contraseña" required minLength={6} value={f.pass} onChange={set('pass')} placeholder="Mínimo 6 caracteres" autoComplete="new-password" name="password" />
        </>}
        <label className="flex items-start gap-3 text-sm text-ink-2">
          <input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} className="mt-0.5 size-4 accent-orange-500" />
          <span>Acepto los términos de uso y la política de privacidad de Mandaditos.</span>
        </label>
        <Button block size="lg" loading={busy} type="submit">{completar ? 'Guardar y continuar' : 'Crear mi cuenta'}</Button>
      </form>
      {!completar ? (
        <>
          <p className="mt-8 text-center text-sm text-ink-2">¿Ya tienes cuenta? <Link to="/entrar" className="font-bold text-gold-600">Inicia sesión</Link></p>
          {!IS_CLIENT_APP && <p className="mt-3 text-center text-xs text-ink-3">¿Eres conductor? Tu cuenta te la crea la oficina de Mandaditos. <Link to="/entrar?modo=conductor" className="font-semibold text-gold-600">Entra aquí</Link></p>}
        </>
      ) : (
        <button onClick={logout} className="mt-8 w-full text-center text-sm text-ink-3">Usar otra cuenta</button>
      )}
    </Shell>
  );
}

export function Recover() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [run, busy] = useAction();
  return (
    <Shell title="Recupera tu acceso" subtitle="Te enviaremos un enlace para crear una contraseña nueva." back="/entrar">
      {sent ? (
        <div className={cx('card p-5 text-sm')}>Listo. Revisa <b>{email}</b> (y la carpeta de spam) para continuar.</div>
      ) : (
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); run(async () => { await resetPassword(email); setSent(true); }); }}>
          <Field label="Correo" icon={Mail} type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <Button block size="lg" loading={busy} type="submit">Enviar enlace</Button>
        </form>
      )}
    </Shell>
  );
}
