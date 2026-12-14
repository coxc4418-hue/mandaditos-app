// Genera los perfiles de instalación para iPhone (web clip de Apple) de las 3 apps en public/iphone/.
// El cliente abre mandaditos-ve.web.app/iphone en Safari, toca "Instalar" y aparece el ícono en su pantalla
// de inicio, a pantalla completa, sin App Store, sin computadora y sin cuenta de Apple.
// Uso: node scripts/iphone-perfiles.mjs   (luego npm run deploy)
import sharp from 'sharp';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const BASE = 'https://mandaditos-ve.web.app';
const APPS = [
  { id: 'mandaditos', nombre: 'Mandaditos', url: `${BASE}/?app=1`, icono: 'ios', bundle: 'com.mandaditos.app' },
  { id: 'panel', nombre: 'M. Panel', url: `${BASE}/?app=admin`, icono: 'admin-android/ios', bundle: 'com.mandaditos.admin' },
  { id: 'conductor', nombre: 'M. Conductor', url: `${BASE}/?app=conductor`, icono: 'conductor-android/ios', bundle: 'com.mandaditos.conductor' }
];
// UUID estable por app: reinstalar reemplaza el ícono en lugar de duplicarlo.
const uuid = (s) => { const h = createHash('sha1').update(s).digest('hex'); return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`.toUpperCase(); };
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

mkdirSync('public/iphone', { recursive: true });
for (const a of APPS) {
  const png = await sharp(`${a.icono}/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png`).resize(256, 256).png().toBuffer();
  await sharp(png).resize(120, 120).toFile(`public/iphone/${a.id}.png`);
  const b64 = png.toString('base64').replace(/.{1,68}/g, '\t\t\t$&\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
	<key>PayloadContent</key>
	<array>
		<dict>
			<key>FullScreen</key>
			<true/>
			<key>IgnoreManifestScope</key>
			<true/>
			<key>Icon</key>
			<data>
${b64}			</data>
			<key>IsRemovable</key>
			<true/>
			<key>Label</key>
			<string>${esc(a.nombre)}</string>
			<key>Precomposed</key>
			<true/>
			<key>URL</key>
			<string>${esc(a.url)}</string>
			<key>PayloadDescription</key>
			<string>Agrega ${esc(a.nombre)} a la pantalla de inicio.</string>
			<key>PayloadDisplayName</key>
			<string>${esc(a.nombre)}</string>
			<key>PayloadIdentifier</key>
			<string>${a.bundle}.webclip</string>
			<key>PayloadType</key>
			<string>com.apple.webClip.managed</string>
			<key>PayloadUUID</key>
			<string>${uuid(a.bundle + '.webclip')}</string>
			<key>PayloadVersion</key>
			<integer>1</integer>
		</dict>
	</array>
	<key>PayloadDescription</key>
	<string>Instala la app ${esc(a.nombre)} (Puerto Ayacucho, Amazonas) en tu iPhone. Solo agrega el ícono de la app: no cambia ningún ajuste ni accede a tus datos. Puedes quitarlo cuando quieras en Ajustes &gt; General &gt; VPN y gestión de dispositivos.</string>
	<key>PayloadDisplayName</key>
	<string>${esc(a.nombre)}</string>
	<key>PayloadIdentifier</key>
	<string>${a.bundle}.perfil</string>
	<key>PayloadOrganization</key>
	<string>Mandaditos</string>
	<key>PayloadRemovalDisallowed</key>
	<false/>
	<key>PayloadType</key>
	<string>Configuration</string>
	<key>PayloadUUID</key>
	<string>${uuid(a.bundle + '.perfil')}</string>
	<key>PayloadVersion</key>
	<integer>1</integer>
</dict>
</plist>
`;
  writeFileSync(`public/iphone/${a.id}.mobileconfig`, xml);
  console.log('  ✓', a.id, a.url);
}
