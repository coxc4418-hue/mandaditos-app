// Revisa desbordes horizontales en varios anchos (320 → 1440) para cliente, panel y conductor.
// Requiere emuladores + VITE_EMU=1 npx vite y los datos de `node scripts/seed.mjs --emu`.
import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'node:fs';

const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const URL0 = process.env.URL || 'http://localhost:5173';
const OUT = 'scripts/.shots/responsive';
mkdirSync(OUT, { recursive: true });
const ANCHOS = [320, 375, 414, 768, 1024, 1440];
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--lang=es-VE'] });
const problemas = [];

async function sesion(email, pass, next) {
  const ctx = await browser.createBrowserContext();
  const p = await ctx.newPage();
  await p.setViewport({ width: 390, height: 844 });
  await p.goto(`${URL0}/entrar?emu=1${next ? `&next=${next}` : ''}`, { waitUntil: 'networkidle2' });
  if (email) {
    await p.type('input[name=email]', email); await p.type('input[name=password]', pass);
    await p.click('button[type=submit]');
    await esperar(3500);
  }
  return p;
}
async function revisar(p, nombre, ruta, antes) {
  for (const w of ANCHOS) {
    await p.setViewport({ width: w, height: w < 768 ? 844 : 900, isMobile: w < 768, hasTouch: w < 768 });
    await p.evaluate((r) => { history.pushState({}, '', r); dispatchEvent(new PopStateEvent('popstate')); }, ruta);
    await esperar(1300);
    if (antes) await antes(p);
    const sobra = await p.evaluate(() => {
      const ancho = document.documentElement.clientWidth;
      const fuera = [...document.querySelectorAll('body *')].filter((e) => {
        const r = e.getBoundingClientRect();
        if (!r.width || getComputedStyle(e).position === 'fixed') return false;
        let x = e.parentElement; while (x) { const o = getComputedStyle(x).overflowX; if (o === 'auto' || o === 'hidden' || o === 'scroll') return false; x = x.parentElement; }
        return r.right > ancho + 1 || r.left < -1;
      }).slice(0, 3).map((e) => `${e.tagName.toLowerCase()}.${String(e.className).split(' ').slice(0, 3).join('.')}`);
      return { d: document.documentElement.scrollWidth - innerWidth, fuera };
    });
    if (sobra.d > 1 || sobra.fuera.length) problemas.push(`${nombre} @${w}px: ${sobra.d}px ${sobra.fuera.join(', ')}`);
    if ([320, 768, 1440].includes(w)) await p.screenshot({ path: `${OUT}/${nombre}-${w}.png` });
  }
}

const pub = await sesion();
await revisar(pub, 'portada', '/inicio');
await revisar(pub, 'registro', '/registro');
await revisar(pub, 'login-conductor', '/entrar?modo=conductor');
const cli = await sesion('cliente@mandaditos.app', process.env.MANDADITOS_CLIENTE_PASS || 'CHANGE_ME_CLIENTE_PASS');
await revisar(cli, 'cliente-inicio', '/');
await revisar(cli, 'cliente-pedir', '/pedir?s=carga');
const adm = await sesion('admin@mandaditos.app', process.env.MANDADITOS_ADMIN_PASS || 'CHANGE_ME_ADMIN_PASS', '/admin');
await revisar(adm, 'panel-conductores', '/admin/conductores');
await revisar(adm, 'panel-ficha', '/admin/conductores', async (p) => {
  await p.evaluate(() => document.querySelector('[data-conductor="V-15333444"] button')?.click());
  await esperar(900);
});
await revisar(adm, 'panel-bandeja', '/admin');
const con = await sesion('V-15333444', process.env.MANDADITOS_CONDUCTOR_PASS || 'CHANGE_ME_CONDUCTOR_PASS', '/conductor');
await revisar(con, 'conductor', '/conductor');
await revisar(con, 'conductor-ficha', '/conductor', async (p) => { await p.evaluate(() => [...document.querySelectorAll('button')].find((b) => /Mi ficha/.test(b.textContent) && b.offsetParent)?.click()); await esperar(500); });

console.log(problemas.length ? `Desbordes:\n${problemas.join('\n')}` : `Sin desbordes en ${ANCHOS.join(', ')} px (11 pantallas).`);
await browser.close();
process.exit(problemas.length ? 1 : 0);
