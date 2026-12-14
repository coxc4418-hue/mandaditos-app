// Detecta si corremos dentro de las APK (Capacitor agrega "MandaditosApp" / "MandaditosAdmin" / "MandaditosConductor" al user agent).
// ?app=1 / ?app=admin / ?app=conductor lo simula en el navegador para pruebas.
const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
let forzado = null;
try {
  const q = new URLSearchParams(location.search).get('app');
  if (q) sessionStorage.setItem('md-app', q);
  forzado = sessionStorage.getItem('md-app');
} catch { /* sin storage */ }
// Ícono instalado en la pantalla de inicio (iPhone / PWA) sin marca: se comporta como la app de clientes.
try {
  const standalone = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  if (!forzado && standalone && !location.pathname.startsWith('/admin') && !location.pathname.startsWith('/conductor')) forzado = '1';
} catch { /* sin matchMedia */ }

export const IS_ADMIN_APP = ua.includes('MandaditosAdmin') || forzado === 'admin';
export const IS_DRIVER_APP = ua.includes('MandaditosConductor') || forzado === 'conductor';
export const IS_APP = ua.includes('MandaditosApp') || IS_ADMIN_APP || IS_DRIVER_APP || !!forzado;
/** APK de clientes (Mandaditos): sin accesos de conductor ni de equipo. */
export const IS_CLIENT_APP = IS_APP && !IS_ADMIN_APP && !IS_DRIVER_APP;
if (IS_APP) document.documentElement.classList.add('is-app');
