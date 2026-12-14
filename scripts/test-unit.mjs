// Pruebas de la lógica pura (zona Amazonas, buscador local, precios y vencimientos).
// Carga los módulos reales de src/ con Vite (soporta los JSON importados).
import { createServer } from 'vite';

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
const geo = await vite.ssrLoadModule('/src/lib/geo.js');
const srv = await vite.ssrLoadModule('/src/lib/servicios.js');
const mon = await vite.ssrLoadModule('/src/lib/moneda.js');
const gps = await vite.ssrLoadModule('/src/lib/gps.js');

let ok = 0, fail = 0;
const t = (nombre, cond) => { if (cond) { ok++; console.log('  ✓', nombre); } else { fail++; console.log('  ✗', nombre); } };

console.log('Zona Amazonas');
t('la sede está en Amazonas', geo.enAmazonas(geo.SEDE));
t('Puerto Ayacucho está en Amazonas', geo.enAmazonas(geo.PUERTO_AYACUCHO));
t('San Fernando de Atabapo está en Amazonas', geo.enAmazonas({ lat: 4.05, lng: -67.70 }));
t('Caracas no está en Amazonas', !geo.enAmazonas({ lat: 10.48, lng: -66.9 }));
t('Puerto Carreño (Colombia) no está en Amazonas', !geo.enAmazonas({ lat: 6.19, lng: -67.48 }));
t('Casuarito (Colombia, frente a Pto. Ayacucho) no está en Amazonas', !geo.enAmazonas({ lat: 5.686, lng: -67.636 }));
t('Caicara del Orinoco (Bolívar) no está en Amazonas', !geo.enAmazonas({ lat: 7.63, lng: -66.16 }));

console.log('Buscador local');
const r1 = geo.buscarLocal('escondido', geo.SEDE);
t('"escondido" encuentra El Escondido', r1.some((x) => /escondido/i.test(x.titulo)));
t('todos los resultados están dentro del estado', r1.every((x) => geo.enAmazonas(x)));
t('"alto carinagua" encuentra el sector', geo.buscarLocal('alto carinagua').some((x) => /carinagua/i.test(x.titulo)));
t('ignora acentos ("atabapo" / "Atabapo")', geo.buscarLocal('atabapo').length > 0);
t('una búsqueda de otro estado no devuelve nada local', geo.buscarLocal('chacaito').length === 0);
t('la distancia sede → Puerto Ayacucho centro es razonable (< 6 km)', geo.haversineKm(geo.SEDE, geo.PUERTO_AYACUCHO) < 6);

console.log('Precios y estados');
const cfg = { tarifas: srv.TARIFAS_BASE };
t('precio sugerido respeta el mínimo', srv.precioSugerido(cfg, 'moto', 0.5) === srv.TARIFAS_BASE.moto.minimo);
t('precio sugerido crece con la distancia', srv.precioSugerido(cfg, 'moto', 10) > srv.precioSugerido(cfg, 'moto', 2));
t('sin distancia no sugiere precio', srv.precioSugerido(cfg, 'moto', null) === null);
t('cada servicio usa vehículos válidos', Object.values(srv.SERVICIOS).every((s) => s.vehiculos.every((v) => srv.VEHICULOS[v])));
t('la línea de tiempo termina en completado', srv.LINEA_TIEMPO.at(-1) === 'completado');

console.log('Vencimientos de conductores');
const dia = (n) => new Date(Date.now() + n * 864e5).toLocaleDateString('en-CA'); // fecha local AAAA-MM-DD
t('fecha pasada = vencido', srv.estadoVence(dia(-1)) === 'vencido');
t('en 10 días = pronto', srv.estadoVence(dia(10)) === 'pronto');
t('en 90 días = ok', srv.estadoVence(dia(90)) === 'ok');
t('sin fecha = null', srv.estadoVence('') === null);
t('alertas solo listan vencidos o por vencer', srv.alertasConductor({ licenciaVence: dia(-3), rcvVence: dia(200), certMedicoVence: dia(5) }).map((a) => a.k).join() === 'licenciaVence,certMedicoVence');

console.log('Monedas de pago');
const tx = { ves: 36.5, cop: 3320 };
t('10 $ en bolívares = 365 Bs', mon.convertir(10, 'ves', tx) === 365);
t('10 $ en pesos = 33.200 COP', mon.convertir(10, 'cop', tx) === 33200);
t('los pesos se redondean hacia arriba a 100', mon.convertir(2.5, 'cop', tx) === 8300);
t('dólares quedan igual', mon.convertir(7.5, 'usd', tx) === 7.5);
t('sin tasa no inventa precio', mon.convertir(10, 'cop', { ves: 36.5, cop: 0 }) === null);
t('sin tasa muestra dólares', mon.enMoneda(10, 'cop', {}).includes('$'));
t('el texto en pesos dice COP', mon.enMoneda(10, 'cop', tx).endsWith('COP'));
t('la cotización congela sus tasas', mon.tasas({ tasaBCV: 40, tasaCOP: 4000 }, { tasa: 36.5, tasaCOP: 3320 }).cop === 3320);
t('equivalencias muestran las otras 2 monedas', mon.equivalencias(10, 'cop', tx).map((x) => x.v).join() === 'usd,ves');
t('cada moneda tiene métodos de pago', ['usd', 'cop', 'ves'].every((m) => srv.metodosDe(m).length >= 2));
t('pedido viejo con pago móvil = bolívares', srv.monedaDe({ pago: 'pago_movil' }) === 'ves');
t('pedido sin datos = dólares', srv.monedaDe({}) === 'usd');

console.log('Finalizar al llegar');
const dest = { lat: 5.6639, lng: -67.6236 };
const mover = (m) => ({ lat: dest.lat + m / 111320, lng: dest.lng, prec: 10 });
t('a 50 m puede finalizar', gps.puedeFinalizar(mover(50), dest));
t('a 190 m puede finalizar', gps.puedeFinalizar(mover(190), dest));
t('a 600 m NO puede finalizar', !gps.puedeFinalizar(mover(600), dest));
t('a 2 km NO puede finalizar', !gps.puedeFinalizar(mover(2000), dest));
t('sin GPS NO puede finalizar', !gps.puedeFinalizar(null, dest));
t('el GPS impreciso solo da 100 m extra', !gps.puedeFinalizar({ ...mover(450), prec: 900 }, dest));
t('lo permitido cabe en la regla del servidor (0,003°)', 300 / 111320 < 0.003);
t('texto de distancia en km', gps.distTxt(1500) === '1,5 km' && gps.distTxt(80) === '80 m');

console.log(`\n${ok} pasaron, ${fail} fallaron`);
await vite.close();
process.exit(fail ? 1 : 0);
