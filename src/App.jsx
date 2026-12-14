import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router';
import { SessionProvider, useSession } from './lib/session.jsx';
import { ToastProvider, FullLoader, Logo, Button, ErrorPantalla } from './components/ui.jsx';
import { IS_APP, IS_ADMIN_APP, IS_DRIVER_APP, IS_CLIENT_APP } from './lib/native.js';
import AppBienvenida from './pages/AppBienvenida.jsx';
import { logout } from './lib/api.js';
import Landing from './pages/Landing.jsx';
import { Login, Register, Recover } from './pages/Auth.jsx';
import Home from './pages/cliente/Home.jsx';
const Pedir = lazy(() => import('./pages/cliente/Pedir.jsx'));
const PedidoView = lazy(() => import('./pages/cliente/Pedido.jsx'));
const MisPedidos = lazy(() => import('./pages/cliente/Pedidos.jsx'));
const Perfil = lazy(() => import('./pages/cliente/Perfil.jsx'));
import AvisosCliente from './components/AvisosCliente.jsx';

const Admin = lazy(() => import('./pages/admin/AdminApp.jsx'));
const Conductor = lazy(() => import('./pages/conductor/ConductorApp.jsx'));
const Iphone = lazy(() => import('./pages/Iphone.jsx'));

function Gate({ children, need }) {
  const s = useSession();
  const loc = useLocation();
  if (s.loading) return <FullLoader />;
  if (!s.user) return <Navigate to={`/entrar?next=${encodeURIComponent(loc.pathname + loc.search)}`} replace />;
  if (cuentaEquivocada(s)) return <CuentaEquivocada s={s} />;
  if (need === 'staff') return s.isStaff ? children : <Navigate to="/" replace />;
  if (IS_CLIENT_APP && s.conductor) return <AppDeConductor />;
  if (s.conductor && !s.isConductor) return <CuentaInactiva />;
  if (need === 'conductor') return s.isConductor ? children : <Navigate to="/" replace />;
  if (!s.profile) return s.isConductor ? <Navigate to="/conductor" replace /> : s.isStaff ? <Navigate to="/admin" replace /> : <Navigate to="/registro?completar=1" replace />;
  return children;
}

/** Conductor cuya cuenta fue desactivada desde el panel. */
function CuentaInactiva() {
  return (
    <div className="grid min-h-full place-items-center bg-app p-6 text-center">
      <div className="max-w-sm">
        <div className="mx-auto mb-6 w-fit rounded-[28px] navy-grad px-5 py-3"><Logo full size={200} /></div>
        <h1 className="font-display text-2xl font-extrabold">Tu cuenta está pausada</h1>
        <p className="mt-2 text-ink-2">La oficina de Mandaditos desactivó temporalmente tu acceso de conductor. Comunícate con ellos para reactivarlo.</p>
        <Button block className="mt-6" variant="soft" onClick={logout}>Cerrar sesión</Button>
      </div>
    </div>
  );
}

/** Un conductor que abre la APK de clientes: se le indica usar su propia app. */
function AppDeConductor() {
  return (
    <div className="grid min-h-full place-items-center bg-app p-6 text-center">
      <div className="max-w-sm">
        <div className="mx-auto mb-6 w-fit rounded-[28px] navy-grad px-5 py-3"><Logo full size={200} /></div>
        <h1 className="font-display text-2xl font-extrabold">Esta es la app de clientes</h1>
        <p className="mt-2 text-ink-2">Tu cuenta es de conductor. Entra con tu cédula en la app <b>Mandaditos Conductor</b>; si no la tienes, pídesela a la oficina.</p>
        <Button block className="mt-6" variant="soft" onClick={logout}>Cerrar sesión</Button>
      </div>
    </div>
  );
}

/**
 * App del Panel abierta con una cuenta que no es del equipo, o app de Conductor con una cuenta que no es de conductor
 * (p. ej. en iPhone, donde los íconos comparten la sesión de Safari). Antes esto causaba un ciclo / ↔ /admin
 * y la pantalla quedaba en blanco.
 */
const cuentaEquivocada = (s) => !!s.user && ((IS_ADMIN_APP && !s.isStaff) || (IS_DRIVER_APP && !s.conductor));

function CuentaEquivocada({ s }) {
  const panel = IS_ADMIN_APP;
  const tipo = s.conductor ? 'de conductor' : s.isStaff ? 'del equipo de la oficina' : 'de cliente';
  return (
    <div className="grid min-h-full place-items-center bg-app p-6 text-center" data-cuenta-equivocada>
      <div className="max-w-sm">
        <div className="mx-auto mb-6 w-fit rounded-[28px] navy-grad px-5 py-3"><Logo full size={200} /></div>
        <h1 className="font-display text-2xl font-extrabold">{panel ? 'Este es el Panel de Mandaditos' : 'Esta es la app de conductores'}</h1>
        <p className="mt-2 text-ink-2">
          Ahora tienes abierta una cuenta <b>{tipo}</b>{s.user?.email && !s.user.email.endsWith('@conductor.mandaditos.app') ? <> ({s.user.email})</> : null}.
          {panel ? ' Para usar el panel entra con el correo del administrador o del asistente.' : ' Para usar esta app entra con tu cédula de conductor.'}
        </p>
        <Button block className="mt-6" onClick={logout}>Cerrar sesión y entrar con otra cuenta</Button>
      </div>
    </div>
  );
}

function Root() {
  const s = useSession();
  if (s.loading) return <FullLoader />;
  if (!s.user) return IS_ADMIN_APP ? <Navigate to="/entrar?next=/admin" replace /> : IS_DRIVER_APP ? <Navigate to="/entrar?next=/conductor" replace /> : IS_APP ? <AppBienvenida /> : <Landing />;
  if (cuentaEquivocada(s)) return <CuentaEquivocada s={s} />;
  if (IS_CLIENT_APP && s.conductor) return <AppDeConductor />;
  if (s.conductor && !s.isConductor) return <CuentaInactiva />;
  if (s.isConductor && !s.profile) return <Navigate to="/conductor" replace />;
  if (IS_ADMIN_APP || (s.isStaff && !s.profile)) return <Navigate to="/admin" replace />;
  if (!s.profile) return <Navigate to="/registro?completar=1" replace />;
  return <Home />;
}

export default function App() {
  return (
    <ToastProvider>
      <SessionProvider>
        <BrowserRouter>
          <AvisosCliente />
          <ErrorPantalla>
          <Suspense fallback={<FullLoader />}>
            <Routes>
              <Route path="/" element={<Root />} />
              <Route path="/inicio" element={<Landing publica />} />
              <Route path="/iphone" element={<Iphone />} />
              <Route path="/instalar" element={<Iphone />} />
              <Route path="/entrar" element={<Login />} />
              <Route path="/registro" element={<Register />} />
              <Route path="/recuperar" element={<Recover />} />
              <Route path="/pedir" element={<Gate><Pedir /></Gate>} />
              <Route path="/pedido/:id" element={<Gate><PedidoView /></Gate>} />
              <Route path="/pedidos" element={<Gate><MisPedidos /></Gate>} />
              <Route path="/perfil" element={<Gate><Perfil /></Gate>} />
              <Route path="/admin/*" element={<Gate need="staff"><Admin /></Gate>} />
              <Route path="/conductor" element={<Gate need="conductor"><Conductor /></Gate>} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
          </ErrorPantalla>
        </BrowserRouter>
      </SessionProvider>
    </ToastProvider>
  );
}
