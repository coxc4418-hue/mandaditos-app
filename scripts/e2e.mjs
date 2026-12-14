// Prueba de punta a punta en Chrome con emuladores (npm run emulators + VITE_EMU=1 npx vite).
// Cliente en teléfono (390×844) y asistente en computadora (1440×900). Guarda capturas en scripts/.shots/e2e.
import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'node:fs';

const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const URL0 = process.env.URL || 'http://localhost:5173';
const OUT = 'scripts/.shots/e2e';
mkdirSync(OUT, { recursive: true });
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
let paso = 0;
const log = (t) => console.log(`  ${++paso}. ${t}`);

const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--use-fake-ui-for-media-stream', '--lang=es-VE'] });
const errores = [];
async function nueva(w, h, mobile) {
  const ctx = await browser.createBrowserContext();
  const p = await ctx.newPage();
  await p.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: !!mobile, hasTouch: !!mobile });
  p.on('pageerror', (e) => errores.push(`${e.message}`));
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|ERR_|net::|tiles|maplibre|photon|nominatim|osrm|dolarapi/i.test(m.text())) errores.push(m.text()); });
  return p;
}
async function clic(p, sel) { await p.waitForSelector(sel, { visible: true, timeout: 15000 }); await p.click(sel); }
async function clicTexto(p, texto, tag = 'button') {
  await p.waitForFunction((t, tg) => [...document.querySelectorAll(tg)].some((b) => b.textContent.trim().includes(t) && b.offsetParent), { timeout: 15000 }, texto, tag);
  await p.evaluate((t, tg) => { const b = [...document.querySelectorAll(tg)].reverse().find((x) => x.textContent.trim().includes(t) && x.offsetParent); b.click(); }, texto, tag);
}
async function escribir(p, sel, txt) { await p.waitForSelector(sel, { visible: true }); await p.click(sel, { clickCount: 3 }); await p.type(sel, txt); }
const foto = (p, n) => p.screenshot({ path: `${OUT}/${n}.png` });
const hayTexto = (p, t, ms = 15000) => p.waitForFunction((x) => document.body.innerText.includes(x), { timeout: ms }, t);

try {
  // ---------- Cliente nuevo en el teléfono ----------
  const c = await nueva(390, 844, true);
  await c.goto(`${URL0}/?emu=1`, { waitUntil: 'networkidle2' });
  await hayTexto(c, 'buenas manos');
  await foto(c, '01-portada');
  log('Portada con textos de la marca y carrusel de vehículos');

  const email = `e2e${Date.now()}@prueba.com`;
  await c.goto(`${URL0}/registro`, { waitUntil: 'networkidle2' });
  await escribir(c, 'input[name=nombre]', 'Carla Prueba');
  await escribir(c, 'input[name=telefono]', '0414-1234567');
  await escribir(c, 'input[name=email]', email);
  await escribir(c, 'input[name=password]', process.env.MANDADITOS_CLIENTE_PASS || 'CHANGE_ME_CLIENTE_PASS');
  await foto(c, '02-registro');
  await clicTexto(c, 'Crear mi cuenta');
  await hayTexto(c, '¿Qué mandadito te hacemos hoy?', 20000);
  await foto(c, '03-inicio-cliente');
  log('Registro del cliente y pantalla de inicio');

  await clic(c, 'a[data-servicio=delivery]');
  await hayTexto(c, '¿Dónde y hacia dónde?');
  await clic(c, 'button[data-punto=origen]');
  await escribir(c, 'input[placeholder^="Sector"]', 'Escondido');
  await hayTexto(c, 'Urb El Escondido');
  await foto(c, '04-buscar-amazonas');
  await clicTexto(c, 'Urb El Escondido I');
  await c.waitForSelector('input[placeholder^="Punto de referencia"]', { visible: true });
  await c.type('input[placeholder^="Punto de referencia"]', 'Casa azul con portón negro');
  await clic(c, 'button[data-punto=destino]');
  await escribir(c, 'input[placeholder^="Sector"]', 'Alto Carinagua');
  await hayTexto(c, 'Alto Carinagua');
  await clicTexto(c, 'Urb Alto Carinagua');
  await esperar(2500);
  await foto(c, '05-ruta');
  log('Búsqueda local de sectores de Puerto Ayacucho y ruta');

  await clic(c, 'button[data-siguiente]');
  await hayTexto(c, 'Elige tu vehículo');
  await clic(c, 'button[data-vehiculo=moto_carga]');
  await esperar(600);
  await foto(c, '06-vehiculo');
  await clic(c, 'button[data-siguiente]');
  await hayTexto(c, 'Detalles del pedido');
  await escribir(c, 'textarea[name=detalles]', 'Buscar 3 cajas de mercado en el abasto y llevarlas a casa de mi mamá.');
  await clic(c, 'button[data-moneda=cop]');
  await hayTexto(c, 'Nequi');
  await foto(c, '07-detalles');
  log('El cliente elige pagar en pesos colombianos');
  await clic(c, 'button[data-siguiente]');
  await hayTexto(c, 'Revisa y envía');
  await foto(c, '08-resumen');
  await clic(c, 'button[data-enviar]');
  await hayTexto(c, '¡Solicitud enviada!', 20000);
  await foto(c, '09-solicitud-enviada');
  log('Pedido enviado: el cliente ve el chat de inmediato');
  const codigo = await c.evaluate(() => document.body.innerText.match(/MD-[A-Z0-9]{5}/)?.[0]);
  await c.type('textarea', 'Hola, ¿cuánto sería?');
  await c.keyboard.press('Enter');
  await clic(c, 'button[aria-label=Enviar]');
  await hayTexto(c, '¿cuánto sería?');

  // ---------- Asistente en la computadora ----------
  const a = await nueva(1440, 900);
  await a.goto(`${URL0}/entrar?next=/admin&emu=1`, { waitUntil: 'networkidle2' });
  await escribir(a, 'input[name=email]', 'asistente@mandaditos.app');
  await escribir(a, 'input[name=password]', process.env.MANDADITOS_ASISTENTE_PASS || 'CHANGE_ME_ASISTENTE_PASS');
  await foto(a, '10-login-panel');
  await clicTexto(a, 'Entrar al panel');
  await hayTexto(a, codigo, 20000);
  await foto(a, '11-bandeja');
  log(`La solicitud ${codigo} aparece en la bandeja del panel`);

  await clic(a, `a[data-pedido="${codigo}"]`);
  await a.waitForSelector('textarea', { visible: true, timeout: 20000 });
  await a.waitForFunction(() => document.body.innerText.split('¿cuánto sería?').length > 2, { timeout: 20000 });
  await a.type('textarea', 'Hola Carla, ya reviso tu solicitud 😊');
  await clic(a, 'button[aria-label=Enviar]');
  await hayTexto(a, 'ya reviso tu solicitud');
  await clic(a, 'button[data-cotizar]');
  await a.waitForSelector('input[name=monto]', { visible: true });
  await a.click('input[name=monto]');
  await a.keyboard.down('Control'); await a.keyboard.press('KeyA'); await a.keyboard.up('Control'); await a.keyboard.press('Backspace');
  await a.type('input[name=monto]', '4.5');
  await foto(a, '12-cotizar');
  await clic(a, 'button[data-enviar-cotizacion]');
  await hayTexto(a, 'Cotizado');
  await foto(a, '13-chat-cotizado');
  log('La asistente responde por chat y envía la cotización');

  // ---------- Cliente acepta ----------
  await hayTexto(c, 'ya reviso tu solicitud', 20000);
  await c.waitForFunction(() => [...document.querySelectorAll('[data-precio-moneda=cop]')].some((e) => e.offsetParent), { timeout: 20000 });
  const precioCop = await c.evaluate(() => [...document.querySelectorAll('[data-precio-moneda=cop]')].find((e) => e.offsetParent).textContent);
  if (!/COP$/.test(precioCop.trim()) || !/15[.,]000/.test(precioCop)) throw new Error(`Precio en pesos inesperado: ${precioCop}`);
  log(`La cotización de 4,50 $ le llega al cliente en pesos: ${precioCop.trim()}`);
  await foto(c, '14-cliente-cotizacion');
  await clic(c, 'button[data-aceptar]');
  await hayTexto(c, 'Confirmado', 20000);
  log('El cliente recibe el precio en el chat y lo acepta');
  await clic(c, 'button[aria-label=Detalles]');
  await c.waitForFunction(() => [...document.querySelectorAll('button[data-cambiar-moneda]')].some((e) => e.offsetParent), { timeout: 15000 });
  await c.evaluate(() => [...document.querySelectorAll('button[data-cambiar-moneda]')].find((e) => e.offsetParent).click());
  await clic(c, 'button[data-elegir-moneda=ves]');
  await esperar(400);
  await foto(c, '14b-cambiar-moneda');
  await clic(c, 'button[data-guardar-moneda]');
  await hayTexto(a, 'Ahora pagaré en bolívares', 20000);
  log('El cliente cambia a bolívares y la asistente ve el aviso en el chat');

  // ---------- Asignación a un conductor con cuenta ----------
  await hayTexto(a, 'Aceptó la cotización', 20000);
  await clic(a, 'button[data-asignar]');
  await clic(a, 'button[data-elegir-conductor="V-15333444"]');
  await foto(a, '15-asignar');
  await clic(a, 'button[data-confirmar-asignacion]');
  await hayTexto(a, 'Vehículo asignado');
  log('La asistente asigna a José Yanes (conductor con cuenta)');

  // ---------- El conductor entra con su cédula ----------
  const d = await nueva(390, 844, true);
  await d.browserContext().overridePermissions(URL0, ['geolocation']);
  await d.setGeolocation({ latitude: 5.70, longitude: -67.60, accuracy: 10 }); // lejos del destino
  await d.goto(`${URL0}/entrar?emu=1`, { waitUntil: 'networkidle2' });
  await clic(d, 'a[data-acceso-conductor]');
  await hayTexto(d, 'Acceso de conductores');
  await escribir(d, 'input[name=email]', 'V-15333444');
  await escribir(d, 'input[name=password]', process.env.MANDADITOS_CONDUCTOR_PASS || 'CHANGE_ME_CONDUCTOR_PASS');
  await foto(d, '16-login-conductor');
  await clicTexto(d, 'Entrar');
  await d.waitForSelector(`button[data-servicio-conductor="${codigo}"]`, { visible: true, timeout: 20000 });
  await esperar(800);
  await foto(d, '17-conductor-servicios');
  log('El conductor entra con su cédula y ve el servicio asignado');
  await clic(d, `button[data-servicio-conductor="${codigo}"]`);
  await hayTexto(d, 'Ir a la recogida');
  await esperar(1800);
  await foto(d, '18-conductor-detalle');
  const cobro = await d.$eval('[data-cobro]', (e) => e.getAttribute('data-cobro') + ' ' + e.textContent);
  if (!cobro.startsWith('ves') || !/Bs/.test(cobro)) throw new Error(`El conductor debería cobrar en bolívares: ${cobro}`);
  log(`El conductor ve el cobro en la moneda del cliente (${cobro.slice(4).trim()})`);
  for (const e of ['En camino', 'En curso']) {
    await clic(d, 'button[data-avanzar]');
    await clicTexto(d, 'Sí, confirmar');
    await hayTexto(a, e, 20000);
    await esperar(900);
  }
  // Lejos del destino: no aparece "completar", solo "Ir al destino"
  await d.waitForSelector('a[data-ir-destino]', { visible: true, timeout: 20000 });
  await d.waitForFunction(() => Number(document.querySelector('[data-distancia-fin]')?.getAttribute('data-distancia-fin')) > 200, { timeout: 20000 });
  if (await d.$('button[data-avanzar]')) throw new Error('No debería poder completar lejos del destino');
  const lejos = await d.$eval('[data-distancia-fin]', (e) => e.textContent);
  await foto(d, '19a-conductor-lejos');
  log(`Lejos del destino no puede finalizar: "${lejos.trim()}"`);

  // Mapa en vivo del panel
  await a.evaluate(() => { history.pushState({}, '', '/admin/mapa'); dispatchEvent(new PopStateEvent('popstate')); });
  await a.waitForSelector('[data-conductor-mapa][data-estado=servicio]', { visible: true, timeout: 30000 });
  await a.waitForSelector('[data-viaje]', { visible: true });
  await esperar(2500);
  await foto(a, '19b-panel-mapa');
  await clic(a, '[data-conductor-mapa][data-estado=servicio]');
  await esperar(1200);
  await foto(a, '19c-panel-mapa-conductor');
  log('El panel ve en el mapa al conductor en servicio y el viaje activo');
  await a.goBack();

  // Llega al destino
  const [mlat, mlng] = (await d.$eval('[data-distancia-fin]', (e) => e.getAttribute('data-meta'))).split(',').map(Number);
  await d.setGeolocation({ latitude: mlat + 0.0004, longitude: mlng, accuracy: 10 });
  await d.waitForSelector('button[data-avanzar]', { visible: true, timeout: 20000 });
  await foto(d, '19d-conductor-llego');
  await clic(d, 'button[data-avanzar]');
  await clicTexto(d, 'Sí, confirmar');
  await hayTexto(a, 'Completado', 20000);
  await esperar(900);
  log('Al llegar al destino (≈45 m) ya puede finalizar y el servicio queda completado');
  await foto(d, '19-conductor-completado');
  await foto(a, '20-panel-completado');
  log('El conductor marca en camino, recogido y completado; el panel lo ve en vivo');

  await hayTexto(c, '¿Cómo te atendimos?', 20000);
  await foto(c, '21-cliente-conductor');
  await clic(c, 'button[aria-label="5 estrellas"]');
  await clicTexto(c, 'Enviar');
  await hayTexto(c, 'Gracias por tu opinión', 15000);
  await foto(c, '22-cliente-final');
  log('El cliente ve el conductor asignado, el estado final y califica');

  // ---------- Registro de un conductor nuevo desde el panel ----------
  await a.evaluate(() => { history.pushState({}, '', '/admin/conductores'); dispatchEvent(new PopStateEvent('popstate')); });
  await hayTexto(a, 'José Yanes');
  await foto(a, '23-conductores');
  await clic(a, 'button[data-nuevo-conductor]');
  const ced = String(20000000 + Math.floor(Math.random() * 9e6));
  await escribir(a, 'input[name=c-nombre]', 'Ramón Prueba');
  await escribir(a, 'input[name=c-cedula]', ced);
  await escribir(a, 'input[name=c-telefono]', '0412-7778899');
  await foto(a, '24-nuevo-conductor');
  await clic(a, 'button[data-pestana-siguiente]');
  await clic(a, 'button[data-tipo=camion]');
  await escribir(a, 'input[name=v-marca]', 'Ford');
  await escribir(a, 'input[name=v-placa]', 'a99bc1x');
  await foto(a, '25-nuevo-vehiculo');
  await clic(a, 'button[data-pestana-siguiente]');
  await clic(a, 'button[data-pestana-siguiente]');
  await hayTexto(a, 'Cuenta del conductor');
  const pass = await a.$eval('input[name=c-pass]', (x) => x.value);
  await foto(a, '26-nuevo-acceso');
  await clic(a, 'button[data-guardar-conductor]');
  await a.waitForSelector('[data-acceso-creado]', { visible: true, timeout: 20000 });
  await foto(a, '27-conductor-creado');
  await a.evaluate(() => [...document.querySelectorAll('[aria-label=Cerrar]')].filter((b) => b.offsetParent).pop()?.click());
  log(`La asistente registra a un conductor nuevo con su cuenta (cédula ${ced})`);

  // El nuevo conductor puede entrar con su cédula de inmediato.
  const n2 = await nueva(390, 844, true);
  await n2.goto(`${URL0}/entrar?modo=conductor&emu=1`, { waitUntil: 'networkidle2' });
  await escribir(n2, 'input[name=email]', ced);
  await escribir(n2, 'input[name=password]', pass);
  await clicTexto(n2, 'Entrar');
  await hayTexto(n2, 'Sin servicios por ahora', 20000);
  await clic(n2, 'button[data-disponible]');
  await hayTexto(n2, 'No disponible');
  await foto(n2, '28-nuevo-conductor-app');
  // Un conductor no puede usar el registro de clientes ni el panel
  await n2.evaluate(() => { history.pushState({}, '', '/admin'); dispatchEvent(new PopStateEvent('popstate')); });
  await esperar(1200);
  if (!n2.url().endsWith('/conductor')) throw new Error(`El conductor no debería entrar al panel (${n2.url()})`);
  log('El conductor nuevo entra, cambia su disponibilidad y no puede abrir el panel');

  // ---------- Pantallas extra ----------
  for (const [ruta, n] of [['/admin/pedidos', '29-pedidos'], ['/admin/clientes', '30-clientes'], ['/admin/reportes', '31-reportes'], ['/admin/ajustes', '32-ajustes']]) {
    await a.evaluate((r) => { history.pushState({}, '', r); dispatchEvent(new PopStateEvent('popstate')); }, ruta);
    await esperar(1500);
    await foto(a, n);
  }
  log('Pedidos, clientes, reportes y ajustes del panel');
  await a.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
  await a.evaluate(() => { history.pushState({}, '', '/admin'); dispatchEvent(new PopStateEvent('popstate')); });
  await esperar(1200);
  await foto(a, '33-panel-telefono');
  await c.evaluate(() => { history.pushState({}, '', '/pedidos'); dispatchEvent(new PopStateEvent('popstate')); });
  await esperar(800);
  await clicTexto(c, 'Historial');
  await esperar(600);
  await foto(c, '34-historial');
  log('Panel en teléfono e historial del cliente');

  // Desbordes horizontales
  for (const [p, n] of [[c, 'cliente'], [a, 'panel'], [d, 'conductor']]) {
    const sobra = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (sobra > 1) throw new Error(`Desborde horizontal de ${sobra}px en ${n}`);
  }
  log('Sin desbordes horizontales');
  console.log(errores.length ? `\nErrores de consola:\n${errores.join('\n')}` : '\nSin errores de consola.');
  console.log(`\nE2E OK: ${paso} pasos`);
} catch (e) {
  console.error('\nFALLÓ en el paso', paso + 1, ':', e.message);
  const ps = await Promise.all((await browser.browserContexts()).map(async (x) => x.pages()));
  let i = 0; for (const p of ps.flat()) await p.screenshot({ path: `${OUT}/fallo-${++i}.png` }).catch(() => {});
  if (errores.length) console.log(errores.join('\n'));
  process.exitCode = 1;
} finally {
  await browser.close();
}
