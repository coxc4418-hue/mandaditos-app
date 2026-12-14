// Botón "Instalar app" (PWA) cuando el navegador lo permite.
import { useSyncExternalStore } from 'react';
let evento = null;
const subs = new Set();
const avisar = () => subs.forEach((f) => f());
if (typeof window !== 'undefined') {
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); evento = e; avisar(); });
  addEventListener('appinstalled', () => { evento = null; avisar(); });
}
export const usePuedeInstalar = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => !!evento);
export async function instalarApp() {
  if (!evento) return false;
  evento.prompt();
  const r = await evento.userChoice.catch(() => null);
  evento = null; avisar();
  return r?.outcome === 'accepted';
}
export const esIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent);
export const enModoApp = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
