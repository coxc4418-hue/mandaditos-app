// Genera íconos (web, PWA, Android) y la imagen para compartir desde public/logo.png.
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';
mkdirSync('scripts/.res', { recursive: true });
const fondo = (s, r) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}"><defs><radialGradient id="g" cx=".5" cy=".3" r=".85"><stop offset="0" stop-color="#1f3f8f"/><stop offset=".55" stop-color="#0a1a3d"/><stop offset="1" stop-color="#040b1f"/></radialGradient></defs><rect width="${s}" height="${s}" rx="${r}" fill="url(#g)"/></svg>`);
const moto = await sharp('scripts/logo-master.png').toBuffer();
async function icono(s, { r = s * 0.22, pad = 0.03, out }) {
  const w = Math.round(s * (1 - pad * 2));
  const m = await sharp(moto).resize(w, w, { fit: 'inside' }).toBuffer();
  const meta = await sharp(m).metadata();
  await sharp(fondo(s, r)).composite([{ input: m, left: Math.round((s - meta.width) / 2), top: Math.round((s - meta.height) / 2) }]).png().toFile(out);
}
await icono(192, { out: 'public/icon-192.png' });
await icono(512, { out: 'public/icon-512.png' });
await icono(512, { r: 0, pad: 0.12, out: 'public/icon-maskable.png' });
await icono(180, { r: 0, out: 'public/apple-touch-icon.png' });
await icono(64, { r: 14, pad: 0.04, out: 'public/favicon.png' });
await icono(1024, { r: 0, pad: 0.2, out: 'scripts/.res/icon-1024.png' });
await icono(1024, { r: 0, pad: 0.12, out: 'scripts/.res/icon-full-1024.png' });
// Imagen para compartir en WhatsApp/redes (1200×630)
const logoW = await sharp('scripts/logo-master.png').resize(1000, 560, { fit: 'inside' }).toBuffer();
const lm = await sharp(logoW).metadata();
const og = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><defs><radialGradient id="g" cx=".5" cy=".2" r=".9"><stop offset="0" stop-color="#1f3f8f"/><stop offset=".5" stop-color="#0a1a3d"/><stop offset="1" stop-color="#040b1f"/></radialGradient></defs><rect width="1200" height="630" fill="url(#g)"/></svg>`);
await sharp(og).composite([{ input: logoW, left: Math.round((1200 - lm.width) / 2), top: Math.round((630 - lm.height) / 2) }]).jpeg({ quality: 86 }).toFile('public/og.jpg');
console.log('íconos listos');
