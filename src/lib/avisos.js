// Avisos sin servidor (plan gratuito): sonido generado con Web Audio, vibración,
// notificación del sistema (si el usuario la permite) y contador en el título de la pestaña.
let ctx = null;
function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}
// Desbloquea el audio con el primer toque (los navegadores lo exigen).
if (typeof window !== 'undefined') {
  const unlock = () => { audio(); removeEventListener('pointerdown', unlock); removeEventListener('keydown', unlock); };
  addEventListener('pointerdown', unlock);
  addEventListener('keydown', unlock);
}

function tono(freq, start, dur, vol = 0.18, type = 'sine') {
  const a = audio();
  if (!a) return;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(0, a.currentTime + start);
  g.gain.linearRampToValueAtTime(vol, a.currentTime + start + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + start + dur);
  o.connect(g).connect(a.destination);
  o.start(a.currentTime + start);
  o.stop(a.currentTime + start + dur + 0.05);
}

/** Sonido corto para un mensaje nuevo. */
export function sonidoMensaje() {
  try { tono(880, 0, 0.18); tono(1320, 0.12, 0.22); } catch { /* sin audio */ }
}
/** Sonido llamativo para un pedido nuevo (panel). */
export function sonidoPedido() {
  try { [0, 0.18, 0.36].forEach((t, i) => tono([784, 988, 1319][i], t, 0.28, 0.24, 'triangle')); tono(1568, 0.62, 0.45, 0.2, 'triangle'); } catch { /* sin audio */ }
}

export function vibrar(p = [120, 60, 120]) { try { navigator.vibrate?.(p); } catch { /* sin vibración */ } }

export const notifPermitidas = () => typeof Notification !== 'undefined' && Notification.permission === 'granted';
export const notifDisponibles = () => typeof Notification !== 'undefined';
export async function pedirPermisoNotif() {
  if (!notifDisponibles()) return 'unsupported';
  if (Notification.permission !== 'default') return Notification.permission;
  try { return await Notification.requestPermission(); } catch { return 'denied'; }
}

/** Muestra una notificación del sistema (solo si la pestaña no está visible). */
export function notificar(titulo, cuerpo, { tag, url, forzar } = {}) {
  if (!notifPermitidas() || (!forzar && document.visibilityState === 'visible')) return;
  try {
    const opts = { body: cuerpo, icon: '/icon-192.png', badge: '/favicon.png', tag, renotify: !!tag };
    if (navigator.serviceWorker?.controller) {
      navigator.serviceWorker.ready.then((r) => r.showNotification(titulo, { ...opts, data: { url } })).catch(() => {});
    } else {
      const n = new Notification(titulo, opts);
      n.onclick = () => { focus(); if (url) location.href = url; n.close(); };
    }
  } catch { /* algunos navegadores móviles no permiten new Notification */ }
}

const BASE_TITLE = typeof document !== 'undefined' ? document.title : 'Mandaditos';
export function contadorTitulo(n, base = BASE_TITLE) {
  document.title = n > 0 ? `(${n}) ${base}` : base;
}
