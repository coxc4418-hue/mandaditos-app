import { createContext, lazy, Suspense, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { NavLink, Routes, Route, Navigate, useNavigate, useLocation, Link } from 'react-router';
import { Inbox, ListChecks, Users, Truck, BarChart3, Settings, LogOut, Bell, BellOff, Sun, Moon, Store, Map as MapIcon } from 'lucide-react';
import { Logo, FullLoader, Avatar, useToast, cx } from '../../components/ui.jsx';
import { useSession } from '../../lib/session.jsx';
import { watchBandeja, latidoEquipo, saveConfig, logout } from '../../lib/api.js';
import { fetchTasaBCV, fetchTasaCOP } from '../../lib/bcv.js';
import { ESTADOS_ACTIVOS } from '../../lib/servicios.js';
import { sonidoPedido, sonidoMensaje, notificar, contadorTitulo, pedirPermisoNotif, notifPermitidas, notifDisponibles, vibrar } from '../../lib/avisos.js';
import { toDate } from '../../lib/format.js';
import Bandeja from './Bandeja.jsx';

const PedidosAdmin = lazy(() => import('./PedidosAdmin.jsx'));
const Clientes = lazy(() => import('./Clientes.jsx'));
const Conductores = lazy(() => import('./Conductores.jsx'));
const Reportes = lazy(() => import('./Reportes.jsx'));
const Ajustes = lazy(() => import('./Ajustes.jsx'));
const MapaAdmin = lazy(() => import('./MapaAdmin.jsx'));

const Ctx = createContext(null);
export const useAdmin = () => useContext(Ctx);

const TABS = [
  { to: '/admin', t: 'Bandeja', I: Inbox, end: true },
  { to: '/admin/pedidos', t: 'Pedidos', I: ListChecks },
  { to: '/admin/mapa', t: 'Mapa', I: MapIcon },
  { to: '/admin/clientes', t: 'Clientes', I: Users },
  { to: '/admin/conductores', t: 'Conductores', c: 'Choferes', I: Truck },
  { to: '/admin/reportes', t: 'Reportes', I: BarChart3 },
  { to: '/admin/ajustes', t: 'Ajustes', I: Settings }
];

export default function AdminApp() {
  const s = useSession();
  const toast = useToast();
  const nav = useNavigate();
  const loc = useLocation();
  const [pedidos, setPedidos] = useState(null);
  const [notif, setNotif] = useState(notifPermitidas());
  const prev = useRef(null);

  // Pedidos en tiempo real + avisos
  useEffect(() => watchBandeja((lista) => {
    setPedidos(lista);
    const antes = prev.current;
    prev.current = new Map(lista.map((p) => [p.id, p]));
    if (!antes) return;
    for (const p of lista) {
      const a = antes.get(p.id);
      if (!a) {
        if (p.estado === 'nuevo') {
          sonidoPedido(); vibrar([200, 80, 200]);
          toast(`🆕 Nueva solicitud ${p.codigo}: ${p.servicioNombre} · ${p.cliente?.nombre}`, 'info');
          notificar(`Nueva solicitud · ${p.servicioNombre}`, `${p.cliente?.nombre}: ${(p.detalles || '').slice(0, 90)}`, { tag: p.id, url: `/admin/c/${p.id}`, forzar: !document.hasFocus() });
        }
        continue;
      }
      if ((p.noLeidoAdmin || 0) > (a.noLeidoAdmin || 0) && p.ultimo?.de === 'cliente') {
        const viendo = location.pathname === `/admin/c/${p.id}` && document.visibilityState === 'visible';
        if (!viendo) {
          sonidoMensaje();
          notificar(`${p.cliente?.nombre} · ${p.codigo}`, p.ultimo.texto, { tag: p.id, url: `/admin/c/${p.id}`, forzar: !document.hasFocus() });
        }
      }
    }
  }), []); // eslint-disable-line react-hooks/exhaustive-deps

  // Señal "asistente en línea" para los clientes
  useEffect(() => {
    latidoEquipo(s.staff.nombre);
    const t = setInterval(() => { if (document.visibilityState === 'visible') latidoEquipo(s.staff.nombre); }, 60000);
    return () => clearInterval(t);
  }, [s.staff.nombre]);

  // Tasa BCV automática (si tiene más de 6 horas)
  useEffect(() => {
    if (!s.configReady) return;
    const t = toDate(s.config.tasaFecha)?.getTime() || 0;
    if (Date.now() - t < 6 * 3600000) return;
    fetchTasaBCV().then((r) => saveConfig({ tasaBCV: Math.round(r.tasa * 100) / 100, tasaFecha: new Date(), tasaFuente: r.fuente })).catch(() => {});
  }, [s.configReady]); // eslint-disable-line react-hooks/exhaustive-deps
  // Tasa del peso colombiano automática (si está en automático y tiene más de 6 horas)
  useEffect(() => {
    if (!s.configReady || s.config.tasaCOPAuto === false) return;
    const t = toDate(s.config.tasaCOPFecha)?.getTime() || 0;
    if (Date.now() - t < 6 * 3600000) return;
    fetchTasaCOP().then((r) => saveConfig({ tasaCOP: Math.round(r.tasa), tasaCOPFecha: new Date(), tasaCOPFuente: r.fuente })).catch(() => {});
  }, [s.configReady]); // eslint-disable-line react-hooks/exhaustive-deps

  const pendientes = useMemo(() => (pedidos || []).filter((p) => p.noLeidoAdmin > 0 || p.estado === 'nuevo').length, [pedidos]);
  const activos = useMemo(() => (pedidos || []).filter((p) => ESTADOS_ACTIVOS.includes(p.estado)).length, [pedidos]);
  useEffect(() => { contadorTitulo(pendientes, 'Panel · Mandaditos'); }, [pendientes]);

  // Clic en notificación del sistema
  useEffect(() => {
    const f = (e) => { if (e.data?.tipo === 'abrir' && e.data.url) nav(e.data.url); };
    navigator.serviceWorker?.addEventListener('message', f);
    return () => navigator.serviceWorker?.removeEventListener('message', f);
  }, [nav]);

  const enChat = /^\/admin\/c\//.test(loc.pathname);
  const ctx = useMemo(() => ({ pedidos, pendientes, activos }), [pedidos, pendientes, activos]);
  if (!pedidos) return <FullLoader text="Cargando el panel…" />;

  return (
    <Ctx.Provider value={ctx}>
      <div className="flex h-[100dvh] flex-col bg-app">
        <header className={cx('z-40 shrink-0 border-b border-line glass safe-top', enChat && 'hidden lg:block')}>
          <div className="mx-auto flex h-16 max-w-[1600px] items-center gap-3 px-3 sm:px-4">
            <Link to="/admin" className="shrink-0"><Logo size={38} withText={false} className="sm:hidden" /><Logo size={38} className="hidden sm:flex" /></Link>
            <span className="hidden rounded-full bg-sky/15 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-sky xl:inline">Panel</span>
            <nav className="no-scrollbar mx-auto hidden min-w-0 items-center gap-1 overflow-x-auto md:flex">
              {TABS.map((t) => (
                <NavLink key={t.to} to={t.to} end={t.end}
                  className={({ isActive }) => cx('relative flex shrink-0 items-center gap-1.5 rounded-xl px-2.5 py-2 text-sm font-semibold transition', isActive || (t.end && enChat) ? 'bg-gold-500/12 text-gold-600' : 'text-ink-2 hover:surface-2')}>
                  <t.I className="size-4" /><span className="hidden lg:inline">{t.t}</span>
                  {t.end && pendientes > 0 && <span className="grid min-w-5 place-items-center rounded-full bg-bad px-1 text-[11px] font-bold text-white">{pendientes}</span>}
                </NavLink>
              ))}
            </nav>
            <div className="ml-auto flex shrink-0 items-center gap-1.5 md:ml-0">
              <span className="hidden items-center gap-1.5 rounded-full surface-2 px-3 py-1.5 text-xs font-semibold sm:flex lg:hidden 2xl:flex"><span className="size-2 rounded-full bg-ok" />{activos} activos</span>
              {notifDisponibles() && (
                <button type="button" onClick={async () => { const r = await pedirPermisoNotif(); setNotif(r === 'granted'); sonidoPedido(); toast(r === 'granted' ? 'Notificaciones activadas. Así sonará un pedido nuevo.' : 'Permite las notificaciones desde el candado de la barra del navegador', r === 'granted' ? 'ok' : 'bad'); }}
                  className={cx('grid size-10 place-items-center rounded-full', notif ? 'text-ok' : 'bg-gold-500/15 text-gold-600')} aria-label="Notificaciones" title={notif ? 'Notificaciones activas (toca para probar el sonido)' : 'Activar notificaciones'}>
                  {notif ? <Bell className="size-5" /> : <BellOff className="size-5" />}
                </button>
              )}
              <button type="button" onClick={() => s.setTheme(s.dark ? 'light' : 'dark')} className="grid size-10 place-items-center rounded-full text-ink-2 hover:surface-2" aria-label="Tema">{s.dark ? <Sun className="size-5" /> : <Moon className="size-5" />}</button>
              <span className="hidden items-center gap-2 pl-1 lg:flex" title={s.staff.email}><Avatar name={s.staff.nombre} size={34} /><span className="max-w-32 truncate text-sm font-semibold">{s.staff.nombre}</span></span>
              {s.profile && <Link to="/" className="hidden size-10 place-items-center rounded-full text-ink-2 hover:surface-2 sm:grid" title="Ver como cliente"><Store className="size-5" /></Link>}
              <button type="button" onClick={logout} className="grid size-10 place-items-center rounded-full text-ink-2 hover:surface-2" aria-label="Cerrar sesión" title="Cerrar sesión"><LogOut className="size-5" /></button>
            </div>
          </div>
        </header>

        <div className="min-h-0 flex-1">
          <Suspense fallback={<FullLoader />}>
            <Routes>
              <Route index element={<Bandeja />} />
              <Route path="c/:id" element={<Bandeja />} />
              <Route path="pedidos" element={<Scroll><PedidosAdmin /></Scroll>} />
              <Route path="mapa" element={<MapaAdmin />} />
              <Route path="clientes" element={<Scroll><Clientes /></Scroll>} />
              <Route path="conductores" element={<Scroll><Conductores /></Scroll>} />
              <Route path="flota" element={<Navigate to="/admin/conductores" replace />} />
              <Route path="reportes" element={<Scroll><Reportes /></Scroll>} />
              <Route path="ajustes" element={<Scroll><Ajustes /></Scroll>} />
              <Route path="*" element={<Navigate to="/admin" replace />} />
            </Routes>
          </Suspense>
        </div>

        <nav className={cx('z-40 shrink-0 border-t border-line glass md:hidden', enChat && 'hidden')} style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 4px)' }}>
          <div className="grid grid-cols-7">
            {TABS.map((t) => (
              <NavLink key={t.to} to={t.to} end={t.end} className={({ isActive }) => cx('relative flex flex-col items-center gap-0.5 py-2 text-[10px] font-semibold', isActive ? 'text-gold-600' : 'text-ink-3')}>
                <span className="relative"><t.I className="size-[22px]" />
                  {t.end && pendientes > 0 && <span className="absolute -right-2.5 -top-1.5 grid min-w-[17px] place-items-center rounded-full bg-bad px-1 text-[10px] font-bold text-white ring-2 ring-[var(--surface)]">{pendientes}</span>}
                </span>
                <span className="max-w-full truncate px-0.5">{t.c || t.t}</span>
              </NavLink>
            ))}
          </div>
        </nav>
      </div>
    </Ctx.Provider>
  );
}

function Scroll({ children }) {
  return <div className="h-full overflow-y-auto"><div className="mx-auto w-full max-w-[1400px] px-3 py-4 sm:px-5 sm:py-6">{children}</div></div>;
}
