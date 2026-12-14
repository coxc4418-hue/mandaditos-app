// Íconos adaptativos y splash para las 3 apps Android: Mandaditos, Mandaditos Panel y Mandaditos Conductor.
// Uso: node scripts/android-assets.mjs   (después de `cap add android` / `cap sync`).
import sharp from 'sharp';
import { existsSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const LOGO = 'scripts/logo-master.png'; // logo sin fondo
const NAVY = '#0a1d4a';
const fondo = (s, r) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}"><defs><radialGradient id="g" cx="50%" cy="38%" r="70%"><stop offset="0" stop-color="#1d3f8f"/><stop offset=".6" stop-color="#0b2257"/><stop offset="1" stop-color="#050f2c"/></radialGradient></defs><rect width="${s}" height="${s}" rx="${r}" fill="url(#g)"/></svg>`);
const etiqueta = (s, texto) => {
  const w = s * (texto.length > 6 ? 0.62 : 0.42); const h = s * 0.13;
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(w)}" height="${Math.round(h)}"><defs><linearGradient id="o" x1="0" x2="1"><stop offset="0" stop-color="#ffb020"/><stop offset="1" stop-color="#ff6a00"/></linearGradient></defs><rect width="100%" height="100%" rx="${h / 2}" fill="url(#o)"/><text x="50%" y="52%" dominant-baseline="middle" text-anchor="middle" font-family="Arial Black,Arial" font-weight="900" font-size="${h * 0.56}" fill="#fff" letter-spacing="1">${texto}</text></svg>`);
};

/** Imagen cuadrada `s`: fondo opcional + logo (ancho `escala`) + etiqueta opcional. */
async function icono(s, { conFondo = true, radio = 0.22, escala = 0.86, texto } = {}) {
  const logo = await sharp(LOGO).trim().resize({ width: Math.round(s * escala) }).png().toBuffer();
  const lm = await sharp(logo).metadata();
  const capas = [{ input: logo, left: Math.round((s - lm.width) / 2), top: Math.round((s - lm.height) / 2 - (texto ? s * 0.06 : 0)) }];
  if (texto) {
    const e = etiqueta(s, texto); const em = await sharp(e).metadata();
    capas.push({ input: e, left: Math.round((s - em.width) / 2), top: Math.round(s / 2 + lm.height / 2 - s * 0.03) });
  }
  const base = conFondo ? sharp(fondo(s, s * radio)) : sharp({ create: { width: s, height: s, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } });
  return base.composite(capas).png().toBuffer();
}

const APPS = [
  { root: 'android', texto: null },
  { root: 'admin-android/android', texto: 'PANEL' },
  { root: 'conductor-android/android', texto: 'CONDUCTOR' }
];
const DENS = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 };

for (const a of APPS) {
  const res = join(a.root, 'app/src/main/res');
  if (!existsSync(res)) { console.log('  (sin proyecto)', a.root); continue; }
  for (const [d, px] of Object.entries(DENS)) {
    const dir = join(res, `mipmap-${d}`);
    mkdirSync(dir, { recursive: true });
    await sharp(await icono(px * 4, { texto: a.texto })).resize(px, px).toFile(join(dir, 'ic_launcher.png'));
    await sharp(await icono(px * 4, { texto: a.texto, radio: 0.5 })).resize(px, px).toFile(join(dir, 'ic_launcher_round.png'));
    // Capa frontal adaptativa (108dp): el logo dentro de la zona segura central.
    const fg = Math.round(px * 2.25);
    await sharp(await icono(fg * 2, { conFondo: false, escala: 0.6, texto: a.texto })).resize(fg, fg).toFile(join(dir, 'ic_launcher_foreground.png'));
  }
  writeFileSync(join(res, 'values/ic_launcher_background.xml'), `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">${NAVY}</color>\n</resources>\n`);
  for (const dir of readdirSync(res).filter((x) => x.startsWith('drawable'))) {
    const f = join(res, dir, 'splash.png');
    if (!existsSync(f)) continue;
    const m = await sharp(f).metadata();
    const s = Math.round(Math.min(m.width, m.height) * 0.62);
    const logo = await icono(s, { conFondo: false, escala: 0.96, texto: a.texto });
    const bg = await sharp(fondo(Math.max(m.width, m.height), 0)).resize(m.width, m.height, { fit: 'cover' }).png().toBuffer();
    await sharp(bg).composite([{ input: logo, gravity: 'center' }]).png().toFile(f + '.tmp');
    await sharp(f + '.tmp').toFile(f);
    const { unlinkSync } = await import('node:fs'); unlinkSync(f + '.tmp');
  }
  console.log('  ✓', a.root);
}
// Vista previa para revisar
const prev = await Promise.all(APPS.map((a) => icono(360, { texto: a.texto })));
await sharp({ create: { width: 1160, height: 400, channels: 4, background: '#ffffff' } })
  .composite(prev.map((b, i) => ({ input: b, left: 20 + i * 380, top: 20 }))).png().toFile('scripts/.shots/iconos-apk.png');
console.log('recursos Android listos');
