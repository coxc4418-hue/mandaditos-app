// Prepara los 3 proyectos iOS (Mandaditos, Mandaditos Panel y Mandaditos Conductor):
// ícono 1024 sin transparencia, splash con el logo, permisos en español en Info.plist y versión.
// Uso: node scripts/ios-assets.mjs   (después de `cap add ios` / `cap sync ios`).
import sharp from 'sharp';
import { existsSync, readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const LOGO = 'scripts/logo-master.png';
const VERSION = '1.1';
const BUILD = '2';
const fondo = (s) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}"><defs><radialGradient id="g" cx="50%" cy="38%" r="70%"><stop offset="0" stop-color="#1d3f8f"/><stop offset=".6" stop-color="#0b2257"/><stop offset="1" stop-color="#050f2c"/></radialGradient></defs><rect width="${s}" height="${s}" fill="url(#g)"/></svg>`);
const etiqueta = (s, texto) => {
  const w = s * (texto.length > 6 ? 0.62 : 0.42); const h = s * 0.13;
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(w)}" height="${Math.round(h)}"><defs><linearGradient id="o" x1="0" x2="1"><stop offset="0" stop-color="#ffb020"/><stop offset="1" stop-color="#ff6a00"/></linearGradient></defs><rect width="100%" height="100%" rx="${h / 2}" fill="url(#o)"/><text x="50%" y="52%" dominant-baseline="middle" text-anchor="middle" font-family="Arial Black,Arial" font-weight="900" font-size="${h * 0.56}" fill="#fff" letter-spacing="1">${texto}</text></svg>`);
};
async function imagen(s, { escala, texto }) {
  const logo = await sharp(LOGO).trim().resize({ width: Math.round(s * escala) }).png().toBuffer();
  const lm = await sharp(logo).metadata();
  const capas = [{ input: logo, left: Math.round((s - lm.width) / 2), top: Math.round((s - lm.height) / 2 - (texto ? s * 0.06 * escala / 0.8 : 0)) }];
  if (texto) {
    const e = etiqueta(Math.round(s * escala / 0.8), texto); const em = await sharp(e).metadata();
    capas.push({ input: e, left: Math.round((s - em.width) / 2), top: Math.round(s / 2 + lm.height / 2 - s * 0.03 * escala / 0.8) });
  }
  // iOS rechaza íconos con canal alfa: se aplana sobre el fondo azul.
  return sharp(fondo(s)).composite(capas).flatten({ background: '#071430' }).removeAlpha().png().toBuffer();
}

const APPS = [
  { root: 'ios', nombre: 'Mandaditos', texto: null },
  { root: 'admin-android/ios', nombre: 'Mandaditos Panel', corto: 'Panel', texto: 'PANEL' },
  { root: 'conductor-android/ios', nombre: 'Mandaditos Conductor', corto: 'Conductor', texto: 'CONDUCTOR' }
];

const PERMISOS = {
  NSLocationWhenInUseUsageDescription: 'Mandaditos usa tu ubicación para marcar el punto de recogida en el mapa y seguir el servicio en Amazonas.',
  NSLocationAlwaysAndWhenInUseUsageDescription: 'Mandaditos usa tu ubicación para marcar el punto de recogida en el mapa y seguir el servicio en Amazonas.',
  NSCameraUsageDescription: 'Mandaditos usa la cámara para tomar fotos de tu pedido, comprobantes de pago o documentos.',
  NSPhotoLibraryUsageDescription: 'Mandaditos usa tus fotos para adjuntar imágenes de tu pedido, comprobantes de pago o documentos.',
  NSPhotoLibraryAddUsageDescription: 'Mandaditos guarda en tus fotos las imágenes que descargues desde la app.'
};
const str = (k, v) => `\t<key>${k}</key>\n\t<string>${v}</string>\n`;

for (const a of APPS) {
  const app = join(a.root, 'App/App');
  if (!existsSync(app)) { console.log('  (sin proyecto)', a.root); continue; }

  // Ícono 1024×1024 (iOS redondea las esquinas solo)
  const iconDir = join(app, 'Assets.xcassets/AppIcon.appiconset');
  await sharp(await imagen(1024, { escala: 0.8, texto: a.texto })).toFile(join(iconDir, 'AppIcon-512@2x.png'));

  // Splash 2732×2732 (las 3 variantes que trae Capacitor)
  const spDir = join(app, 'Assets.xcassets/Splash.imageset');
  const splash = await imagen(2732, { escala: 0.34, texto: a.texto });
  for (const f of readdirSync(spDir).filter((x) => x.endsWith('.png'))) await sharp(splash).toFile(join(spDir, f));

  // Info.plist
  const pf = join(app, 'Info.plist');
  let p = readFileSync(pf, 'utf8');
  p = p.replace(/<key>CFBundleDevelopmentRegion<\/key>\s*<string>[^<]*<\/string>/, '<key>CFBundleDevelopmentRegion</key>\n\t<string>es</string>');
  p = p.replace(/<key>CFBundleDisplayName<\/key>\s*<string>[^<]*<\/string>/, `<key>CFBundleDisplayName</key>\n\t<string>${a.corto ? a.nombre.replace('Mandaditos ', 'M. ') : a.nombre}</string>`);
  p = p.replace(/<key>UIRequiredDeviceCapabilities<\/key>\s*<array>[\s\S]*?<\/array>/, '<key>UIRequiredDeviceCapabilities</key>\n\t<array>\n\t\t<string>arm64</string>\n\t</array>');
  // iPhone: solo vertical (la app está diseñada para retrato). iPad: todas.
  p = p.replace(/<key>UISupportedInterfaceOrientations<\/key>\s*<array>[\s\S]*?<\/array>/, '<key>UISupportedInterfaceOrientations</key>\n\t<array>\n\t\t<string>UIInterfaceOrientationPortrait</string>\n\t</array>');
  for (const k of [...Object.keys(PERMISOS), 'ITSAppUsesNonExemptEncryption', 'UIStatusBarStyle']) {
    p = p.replace(new RegExp(`\\s*<key>${k}</key>\\s*<(string|true|false)[^>]*?(/>|>[^<]*</string>)`), '');
  }
  let extra = Object.entries(PERMISOS).map(([k, v]) => str(k, v)).join('');
  extra += '\t<key>ITSAppUsesNonExemptEncryption</key>\n\t<false/>\n';
  extra += str('UIStatusBarStyle', 'UIStatusBarStyleLightContent');
  p = p.replace(/<\/dict>\s*<\/plist>\s*$/, `${extra}</dict>\n</plist>\n`);
  writeFileSync(pf, p);

  // Versión y nombre visible en el proyecto Xcode
  const xf = join(a.root, 'App/App.xcodeproj/project.pbxproj');
  let x = readFileSync(xf, 'utf8');
  x = x.replace(/MARKETING_VERSION = [^;]+;/g, `MARKETING_VERSION = ${VERSION};`).replace(/CURRENT_PROJECT_VERSION = [^;]+;/g, `CURRENT_PROJECT_VERSION = ${BUILD};`);
  x = x.replace(/TARGETED_DEVICE_FAMILY = "?[^;]+"?;/g, 'TARGETED_DEVICE_FAMILY = "1,2";');
  writeFileSync(xf, x);
  console.log('  ✓', a.root);
}
const prev = await Promise.all(APPS.map((a) => imagen(360, { escala: 0.8, texto: a.texto })));
await sharp({ create: { width: 1160, height: 400, channels: 3, background: '#ffffff' } })
  .composite(prev.map((b, i) => ({ input: b, left: 20 + i * 380, top: 20 }))).png().toFile('scripts/.shots/iconos-ios.png');
console.log('recursos iOS listos');
