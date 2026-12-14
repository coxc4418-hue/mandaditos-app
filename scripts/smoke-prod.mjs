// Prueba rápida contra producción (https://mandaditos-ve.web.app): portada y acceso de cada rol. No crea pedidos.
import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'node:fs';

const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const URL0 = process.env.URL || 'https://mandaditos-ve.web.app';
const OUT = 'scripts/.shots/prod';
mkdirSync(OUT, { recursive: true });
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--lang=es-VE'] });
const errores = [];
let ok = 0;

async function caso(nombre, { email, pass, next, espera, url, ancho = 390 }) {
  const ctx = await browser.createBrowserContext();
  const p = await ctx.newPage();
  await p.setViewport({ width: ancho, height: ancho < 768 ? 844 : 900, isMobile: ancho < 768 });
  p.on('pageerror', (e) => errores.push(`${nombre}: ${e.message}`));
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|tiles|maplibre|photon|nominatim|osrm|dolarapi/i.test(m.text())) errores.push(`${nombre}: ${m.text()}`); });
  await p.goto(`${URL0}${email ? `/entrar${next ? `?next=${next}` : ''}` : url || '/'}`, { waitUntil: 'networkidle2' });
  if (email) {
    await p.type('input[name=email]', email);
    await p.type('input[name=password]', pass);
    await p.click('button[type=submit]');
  }
  await p.waitForFunction((t) => document.body.innerText.includes(t), { timeout: 25000 }, espera);
  await new Promise((r) => setTimeout(r, 1500));
  await p.screenshot({ path: `${OUT}/${nombre}.png` });
  console.log(`  ✓ ${nombre} → ${new URL(p.url()).pathname}`);
  ok++;
  await ctx.close();
}

try {
  await caso('portada', { espera: 'buenas manos' });
  await caso('cliente', { email: 'cliente@mandaditos.app', pass: process.env.MANDADITOS_CLIENTE_PASS || 'CHANGE_ME_CLIENTE_PASS', espera: '¿Qué mandadito te hacemos hoy?' });
  await caso('asistente', { email: 'asistente@mandaditos.app', pass: process.env.MANDADITOS_ASISTENTE_PASS || 'CHANGE_ME_ASISTENTE_PASS', next: '/admin', espera: 'Bandeja', ancho: 1440 });
  await caso('admin-conductores', { email: 'admin@mandaditos.app', pass: process.env.MANDADITOS_ADMIN_PASS || 'CHANGE_ME_ADMIN_PASS', next: '/admin/conductores', espera: 'José Yanes', ancho: 1440 });
  await caso('conductor', { email: 'V-15333444', pass: process.env.MANDADITOS_CONDUCTOR_PASS || 'CHANGE_ME_CONDUCTOR_PASS', next: '/conductor', espera: 'Servicios asignados' });
  console.log(errores.length ? `\nErrores de consola:\n${errores.join('\n')}` : '\nSin errores de consola.');
  console.log(`PRODUCCIÓN OK: ${ok}/5`);
} catch (e) {
  console.error('FALLÓ:', e.message, errores.join('\n'));
  process.exitCode = 1;
} finally {
  await browser.close();
}
