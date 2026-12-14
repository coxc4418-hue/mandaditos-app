// Service worker mínimo: red primero, caché como respaldo para la carcasa de la app.
const CACHE = 'mandaditos-v2';
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['/', '/logo.webp']))); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('.mobileconfig')) return;
  e.respondWith(
    fetch(e.request).then((r) => {
      const html = (r.headers.get('content-type') || '').includes('text/html');
      if (r.ok && ((u.pathname.startsWith('/assets/') && !html) || u.pathname === '/')) { const c = r.clone(); caches.open(CACHE).then((x) => x.put(e.request, c)); }
      return r;
    // Sin red: lo guardado; la portada guardada solo sirve para abrir páginas (nunca en lugar de un archivo .js/.css,
    // eso dejaba la pantalla en blanco con mala señal o tras publicar una versión nueva).
    }).catch(() => caches.match(e.request).then((m) => m || (e.request.mode === 'navigate' ? caches.match('/') : Response.error())))
  );
});
// Al tocar una notificación: enfoca la app abierta y la lleva al pedido, o abre una ventana nueva.
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = e.notification.data?.url || '/';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => {
    const c = cs.find((x) => x.url.startsWith(self.location.origin));
    if (c) { c.postMessage({ tipo: 'abrir', url }); return c.focus(); }
    return self.clients.openWindow(url);
  }));
});
