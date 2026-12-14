// Pruebas de firestore.rules contra el emulador (npm run emulators en otra terminal).
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { readFileSync } from 'node:fs';
import { doc, setDoc, getDoc, updateDoc, addDoc, collection, Timestamp, deleteDoc, getDocs, writeBatch, increment } from 'firebase/firestore';

const env = await initializeTestEnvironment({
  projectId: 'demo-mandaditos',
  firestore: { rules: readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8'), host: '127.0.0.1', port: 8080 }
});
await env.clearFirestore();

let ok = 0, fail = 0;
async function t(nombre, fn) {
  try { await fn(); ok++; console.log('  ✓', nombre); } catch (e) { fail++; console.log('  ✗', nombre, '\n    ', e.message.split('\n')[0]); }
}

const ana = env.authenticatedContext('ana', { email: 'ana@gmail.com' });
const beto = env.authenticatedContext('beto', { email: 'beto@gmail.com' });
const admin = env.authenticatedContext('adm', { email: 'admin@mandaditos.app' });
const asis = env.authenticatedContext('asis', { email: 'asis@mandaditos.app' });
const asisOff = env.authenticatedContext('off', { email: 'off@mandaditos.app' });
const anon = env.unauthenticatedContext();
const cond = env.authenticatedContext('cond', { email: '15333444@conductor.mandaditos.app' });
const cond2 = env.authenticatedContext('cond2', { email: '16000000@conductor.mandaditos.app' });
const condOff = env.authenticatedContext('condoff', { email: '17000000@conductor.mandaditos.app' });
const db = (c) => c.firestore();

await env.withSecurityRulesDisabled(async (c) => {
  const d = c.firestore();
  await setDoc(doc(d, 'admins', 'asis'), { nombre: 'Asis', rol: 'asistente', activo: true });
  await setDoc(doc(d, 'admins', 'off'), { nombre: 'Off', rol: 'asistente', activo: false });
  await setDoc(doc(d, 'conductores', 'cond2'), { nombre: 'Pedro', activo: true, vehiculo: { tipo: 'moto' } });
  await setDoc(doc(d, 'conductores', 'condoff'), { nombre: 'Inactivo', activo: false, vehiculo: { tipo: 'moto' } });
  await setDoc(doc(d, 'users', 'beto'), { nombre: 'Beto', telefono: '04140000000', email: 'b', cedula: '', pedidos: 0, bloqueado: true });
});

const H = (e) => [{ e, at: Timestamp.now(), por: 'x' }];
const pedidoBase = (o = {}) => ({
  servicio: 'delivery', servicioNombre: 'Delivery', vehiculo: 'moto', clienteId: 'ana', cliente: { nombre: 'Ana' },
  origen: { lat: 5.666, lng: -67.588, titulo: 'Sede' }, destino: { lat: 5.66, lng: -67.62, titulo: 'Centro' },
  detalles: 'Llevar un sobre', estado: 'nuevo', historial: H('nuevo'), noLeidoAdmin: 1, noLeidoCliente: 0, ...o
});

console.log('Usuarios');
await t('cliente crea su perfil', () => assertSucceeds(setDoc(doc(db(ana), 'users', 'ana'), { nombre: 'Ana Pérez', telefono: '04141234567', email: 'ana@gmail.com', cedula: '', pedidos: 0 })));
await t('no crea perfil ajeno', () => assertFails(setDoc(doc(db(ana), 'users', 'zz'), { nombre: 'X', telefono: '04141234567', email: 'x', cedula: '', pedidos: 0 })));
await t('no se marca bloqueado=false ni campos extra al crear', () => assertFails(setDoc(doc(db(ana), 'users', 'ana2'), { nombre: 'Ana', telefono: '04141234567', email: 'a', cedula: '', pedidos: 0, bloqueado: false })));
await t('no puede quitarse el bloqueo', () => assertFails(updateDoc(doc(db(beto), 'users', 'beto'), { bloqueado: false })));
await t('edita su teléfono', () => assertSucceeds(updateDoc(doc(db(ana), 'users', 'ana'), { telefono: '04149998877' })));
await t('no lee otro perfil', () => assertFails(getDoc(doc(db(ana), 'users', 'beto'))));
await t('asistente lee perfiles', () => assertSucceeds(getDoc(doc(db(asis), 'users', 'ana'))));
await t('asistente desactivada no lee perfiles', () => assertFails(getDoc(doc(db(asisOff), 'users', 'ana'))));
await t('asistente bloquea cliente', () => assertSucceeds(updateDoc(doc(db(asis), 'users', 'beto'), { bloqueado: true })));

console.log('Pedidos: creación');
await t('cliente crea pedido válido (con contador de pedidos)', async () => {
  const b = writeBatch(db(ana));
  b.set(doc(db(ana), 'pedidos', 'p1'), pedidoBase());
  b.update(doc(db(ana), 'users', 'ana'), { pedidos: increment(1) });
  await assertSucceeds(b.commit());
});
await t('no crea pedido fuera de Amazonas (Caracas)', () => assertFails(setDoc(doc(db(ana), 'pedidos', 'px'), pedidoBase({ origen: { lat: 10.48, lng: -66.9 } }))));
await t('no crea pedido con destino fuera del estado', () => assertFails(setDoc(doc(db(ana), 'pedidos', 'px'), pedidoBase({ destino: { lat: 7.6, lng: -66.1 } }))));
await t('no crea pedido ya cotizado', () => assertFails(setDoc(doc(db(ana), 'pedidos', 'px'), pedidoBase({ cotizacion: { monto: 1 } }))));
await t('no crea pedido con estado distinto de nuevo', () => assertFails(setDoc(doc(db(ana), 'pedidos', 'px'), pedidoBase({ estado: 'confirmado' }))));
await t('no crea pedido a nombre de otro', () => assertFails(setDoc(doc(db(ana), 'pedidos', 'px'), pedidoBase({ clienteId: 'beto' }))));
await t('no crea con servicio inválido', () => assertFails(setDoc(doc(db(ana), 'pedidos', 'px'), pedidoBase({ servicio: 'taxi' }))));
await t('no crea con vehículo inválido', () => assertFails(setDoc(doc(db(ana), 'pedidos', 'px'), pedidoBase({ vehiculo: 'avion' }))));
await t('cliente bloqueado no puede pedir', () => assertFails(setDoc(doc(db(beto), 'pedidos', 'pb'), pedidoBase({ clienteId: 'beto' }))));
await t('mandado sin destino es válido', () => assertSucceeds(setDoc(doc(db(ana), 'pedidos', 'p2'), pedidoBase({ servicio: 'mandado', destino: null }))));
await t('anónimo no crea', () => assertFails(setDoc(doc(db(anon), 'pedidos', 'pz'), pedidoBase())));
await t('no crea pedido con moneda inválida', () => assertFails(setDoc(doc(db(ana), 'pedidos', 'px'), pedidoBase({ moneda: 'eur' }))));
await t('crea pedido pagando en pesos', () => assertSucceeds(setDoc(doc(db(ana), 'pedidos', 'pcop'), pedidoBase({ moneda: 'cop', pago: 'nequi' }))));

console.log('Moneda de pago');
await t('cliente cambia a bolívares (con aviso al equipo)', () => assertSucceeds(updateDoc(doc(db(ana), 'pedidos', 'pcop'), { moneda: 'ves', pago: 'pago_movil', noLeidoAdmin: 2, noLeidoCliente: 0, ultimo: { texto: 'x' } })));
await t('cliente no pone una moneda inválida', () => assertFails(updateDoc(doc(db(ana), 'pedidos', 'pcop'), { moneda: 'eur', pago: 'x' })));
await t('cliente no cambia el precio al cambiar la moneda', () => assertFails(updateDoc(doc(db(ana), 'pedidos', 'pcop'), { moneda: 'usd', pago: 'zelle', cotizacion: { monto: 1 } })));
await t('otro cliente no cambia la moneda', () => assertFails(updateDoc(doc(db(beto), 'pedidos', 'pcop'), { moneda: 'usd', pago: 'zelle' })));
await t('asistente actualiza la tasa del peso', () => assertSucceeds(setDoc(doc(db(asis), 'config', 'general'), { tasaCOP: 3320, tasaCOPFecha: new Date(), tasaCOPFuente: 'manual', tasaCOPAuto: false }, { merge: true })));

console.log('Pedidos: lectura y chat');
await t('dueño lee su pedido', () => assertSucceeds(getDoc(doc(db(ana), 'pedidos', 'p1'))));
await t('otro cliente no lo lee', () => assertFails(getDoc(doc(db(beto), 'pedidos', 'p1'))));
await t('asistente lo lee', () => assertSucceeds(getDoc(doc(db(asis), 'pedidos', 'p1'))));
await t('cliente escribe en su chat', () => assertSucceeds(addDoc(collection(db(ana), 'pedidos', 'p1', 'mensajes'), { de: 'cliente', uid: 'ana', tipo: 'texto', texto: 'Hola' })));
await t('cliente no se hace pasar por el equipo', () => assertFails(addDoc(collection(db(ana), 'pedidos', 'p1', 'mensajes'), { de: 'equipo', uid: 'ana', tipo: 'texto', texto: 'Precio $0' })));
await t('cliente no envía mensajes de sistema', () => assertFails(addDoc(collection(db(ana), 'pedidos', 'p1', 'mensajes'), { de: 'sistema', uid: 'ana', tipo: 'texto', texto: 'x' })));
await t('cliente no envía cotizaciones', () => assertFails(addDoc(collection(db(ana), 'pedidos', 'p1', 'mensajes'), { de: 'cliente', uid: 'ana', tipo: 'cotizacion', texto: 'x' })));
await t('otro cliente no escribe en ese chat', () => assertFails(addDoc(collection(db(beto), 'pedidos', 'p1', 'mensajes'), { de: 'cliente', uid: 'beto', tipo: 'texto', texto: 'x' })));
await t('otro cliente no lee ese chat', () => assertFails(getDocs(collection(db(beto), 'pedidos', 'p1', 'mensajes'))));
await t('dueño lee su chat', () => assertSucceeds(getDocs(collection(db(ana), 'pedidos', 'p1', 'mensajes'))));
await t('nadie edita mensajes', async () => {
  const r = await addDoc(collection(db(asis), 'pedidos', 'p1', 'mensajes'), { de: 'equipo', texto: 'hola', tipo: 'texto' });
  await assertFails(updateDoc(doc(db(asis), 'pedidos', 'p1', 'mensajes', r.id), { texto: 'otro' }));
});
await t('cliente suma 1 a no leídos del equipo', () => assertSucceeds(updateDoc(doc(db(ana), 'pedidos', 'p1'), { noLeidoAdmin: 2, ultimo: { texto: 'Hola' } })));
await t('cliente no suma 5 de golpe', () => assertFails(updateDoc(doc(db(ana), 'pedidos', 'p1'), { noLeidoAdmin: 7 })));
await t('cliente pone en 0 sus no leídos', () => assertSucceeds(updateDoc(doc(db(ana), 'pedidos', 'p1'), { noLeidoCliente: 0 })));
await t('cliente no se pone precio', () => assertFails(updateDoc(doc(db(ana), 'pedidos', 'p1'), { cotizacion: { monto: 0.1 } })));
await t('cliente no se confirma sin cotización', () => assertFails(updateDoc(doc(db(ana), 'pedidos', 'p1'), { estado: 'confirmado', historial: [...H('nuevo'), ...H('confirmado')] })));

console.log('Pedidos: flujo');
await t('asistente cotiza', () => assertSucceeds(updateDoc(doc(db(asis), 'pedidos', 'p1'), { estado: 'cotizado', cotizacion: { monto: 3 }, historial: [...H('nuevo'), ...H('cotizado')] })));
await t('cliente no completa el pedido', () => assertFails(updateDoc(doc(db(ana), 'pedidos', 'p1'), { estado: 'completado', historial: [...H('nuevo'), ...H('cotizado'), ...H('completado')] })));
await t('cliente no cambia el monto al aceptar', () => assertFails(updateDoc(doc(db(ana), 'pedidos', 'p1'), { estado: 'confirmado', cotizacion: { monto: 1 }, historial: [...H('nuevo'), ...H('cotizado'), ...H('confirmado')] })));
await t('cliente pide ajuste', () => assertSucceeds(updateDoc(doc(db(ana), 'pedidos', 'p1'), { estado: 'en_atencion', historial: [...H('nuevo'), ...H('cotizado'), ...H('en_atencion')], noLeidoAdmin: 3 })));
await t('asistente vuelve a cotizar', () => assertSucceeds(updateDoc(doc(db(asis), 'pedidos', 'p1'), { estado: 'cotizado', historial: [...H('nuevo'), ...H('cotizado'), ...H('en_atencion'), ...H('cotizado')] })));
await t('cliente acepta la cotización', () => assertSucceeds(updateDoc(doc(db(ana), 'pedidos', 'p1'), { estado: 'confirmado', historial: [...H('nuevo'), ...H('cotizado'), ...H('en_atencion'), ...H('cotizado'), ...H('confirmado')] })));
await t('asistente asigna vehículo', () => assertSucceeds(updateDoc(doc(db(asis), 'pedidos', 'p1'), { estado: 'asignado', asignado: { conductor: 'Luis' } })));
await t('cliente ya no puede cancelar (vehículo asignado)', () => assertFails(updateDoc(doc(db(ana), 'pedidos', 'p1'), { estado: 'cancelado', canceladoPor: 'cliente', motivoCancelacion: 'x', historial: [...H('a'), ...H('b'), ...H('c'), ...H('d'), ...H('e'), ...H('f')] })));
await t('cliente no califica antes de terminar', () => assertFails(updateDoc(doc(db(ana), 'pedidos', 'p1'), { calificacion: 5, comentario: '' })));
await t('asistente completa', () => assertSucceeds(updateDoc(doc(db(asis), 'pedidos', 'p1'), { estado: 'completado' })));
await t('cliente califica 5', () => assertSucceeds(updateDoc(doc(db(ana), 'pedidos', 'p1'), { calificacion: 5, comentario: 'Excelente' })));
await t('cliente no califica dos veces', () => assertFails(updateDoc(doc(db(ana), 'pedidos', 'p1'), { calificacion: 1, comentario: '' })));
await t('cliente cancela pedido nuevo', () => assertSucceeds(updateDoc(doc(db(ana), 'pedidos', 'p2'), { estado: 'cancelado', canceladoPor: 'cliente', motivoCancelacion: 'Ya no', historial: [...H('nuevo'), ...H('cancelado')] })));
await t('cliente no borra pedidos', () => assertFails(deleteDoc(doc(db(ana), 'pedidos', 'p2'))));
await t('asistente no borra pedidos', () => assertFails(deleteDoc(doc(db(asis), 'pedidos', 'p2'))));
await t('admin borra pedidos', () => assertSucceeds(deleteDoc(doc(db(admin), 'pedidos', 'p2'))));

console.log('Configuración y equipo');
await t('cualquiera lee la configuración', () => assertSucceeds(getDoc(doc(db(anon), 'config', 'general'))));
await t('admin guarda configuración', () => assertSucceeds(setDoc(doc(db(admin), 'config', 'general'), { whatsapp: '0414', tasaBCV: 40 }, { merge: true })));
await t('asistente actualiza la tasa', () => assertSucceeds(setDoc(doc(db(asis), 'config', 'general'), { tasaBCV: 41, tasaFecha: new Date() }, { merge: true })));
await t('asistente no cambia el WhatsApp', () => assertFails(setDoc(doc(db(asis), 'config', 'general'), { whatsapp: '0000' }, { merge: true })));
await t('cliente no cambia la configuración', () => assertFails(setDoc(doc(db(ana), 'config', 'general'), { tasaBCV: 1 }, { merge: true })));
await t('asistente marca presencia', () => assertSucceeds(setDoc(doc(db(asis), 'config', 'presencia'), { visto: new Date() })));
await t('cliente no marca presencia', () => assertFails(setDoc(doc(db(ana), 'config', 'presencia'), { visto: new Date() })));
await t('cliente no se nombra asistente', () => assertFails(setDoc(doc(db(ana), 'admins', 'ana'), { nombre: 'Ana', rol: 'admin', activo: true })));
await t('asistente no crea admins', () => assertFails(setDoc(doc(db(asis), 'admins', 'zz'), { nombre: 'Z', rol: 'admin' })));
await t('asistente no se sube a admin', () => assertFails(updateDoc(doc(db(asis), 'admins', 'asis'), { rol: 'admin' })));
await t('admin crea asistente', () => assertSucceeds(setDoc(doc(db(admin), 'admins', 'nueva'), { nombre: 'Nueva', rol: 'asistente', activo: true })));

console.log('Conductores');
const ficha = { nombre: 'José Yanes', cedula: 'V-15333444', activo: true, disponible: true, vehiculo: { tipo: 'moto_carga', placa: 'AD12FG' } };
await t('asistente crea la ficha del conductor', () => assertSucceeds(setDoc(doc(db(asis), 'conductores', 'cond'), ficha)));
await t('asistente guarda sus documentos privados', () => assertSucceeds(setDoc(doc(db(asis), 'conductores', 'cond', 'privado', 'documentos'), { fotoLicencia: 'data:x' })));
await t('asistente registra el acceso por cédula', () => assertSucceeds(setDoc(doc(db(asis), 'accesos', '15333444'), { email: '15333444@conductor.mandaditos.app', uid: 'cond' })));
await t('cualquiera consulta un acceso puntual (login con cédula)', () => assertSucceeds(getDoc(doc(db(anon), 'accesos', '15333444'))));
await t('nadie lista los accesos', () => assertFails(getDocs(collection(db(anon), 'accesos'))));
await t('cliente no crea accesos', () => assertFails(setDoc(doc(db(ana), 'accesos', '1'), { email: 'x' })));
await t('cliente no crea conductores', () => assertFails(setDoc(doc(db(ana), 'conductores', 'ana'), ficha)));
await t('no se crea conductor con vehículo inválido', () => assertFails(setDoc(doc(db(asis), 'conductores', 'zz'), { ...ficha, vehiculo: { tipo: 'avion' } })));
await t('cliente no ve conductores', () => assertFails(getDocs(collection(db(ana), 'conductores'))));
await t('conductor lee su ficha', () => assertSucceeds(getDoc(doc(db(cond), 'conductores', 'cond'))));
await t('conductor lee sus documentos', () => assertSucceeds(getDoc(doc(db(cond), 'conductores', 'cond', 'privado', 'documentos'))));
await t('conductor no lee la ficha de otro', () => assertFails(getDoc(doc(db(cond), 'conductores', 'cond2'))));
await t('conductor no lista conductores', () => assertFails(getDocs(collection(db(cond), 'conductores'))));
await t('conductor cambia su disponibilidad', () => assertSucceeds(updateDoc(doc(db(cond), 'conductores', 'cond'), { disponible: false, visto: new Date() })));
await t('conductor no se reactiva ni edita su placa', () => assertFails(updateDoc(doc(db(cond), 'conductores', 'cond'), { vehiculo: { tipo: 'moto', placa: 'X' } })));
await t('conductor comparte su ubicación GPS', () => assertSucceeds(updateDoc(doc(db(cond), 'conductores', 'cond'), { pos: { lat: 5.66, lng: -67.62, prec: 12, t: new Date() }, visto: new Date() })));
await t('ubicación con campos extra no se acepta', () => assertFails(updateDoc(doc(db(cond), 'conductores', 'cond'), { pos: { lat: 5.66, lng: -67.62, t: new Date(), hack: 1 } })));
await t('ubicación con texto en vez de número no se acepta', () => assertFails(updateDoc(doc(db(cond), 'conductores', 'cond'), { pos: { lat: 'x', lng: -67.62, t: new Date() } })));
await t('conductor no escribe la ubicación de otro', () => assertFails(updateDoc(doc(db(cond), 'conductores', 'cond2'), { pos: { lat: 5.66, lng: -67.62, t: new Date() } })));
await t('conductor no edita sus documentos', () => assertFails(setDoc(doc(db(cond), 'conductores', 'cond', 'privado', 'documentos'), { fotoLicencia: 'y' })));
await t('conductor no se registra como cliente', () => assertFails(setDoc(doc(db(cond), 'users', 'cond'), { nombre: 'José', telefono: '04141234567', email: 'x', cedula: '', pedidos: 0 })));
await t('conductor no ve el equipo ni clientes', () => assertFails(getDoc(doc(db(cond), 'users', 'ana'))));
await t('conductor no ve la bandeja', () => assertFails(getDocs(collection(db(cond), 'pedidos'))));
await t('asistente borra conductores no, admin sí', async () => {
  await assertFails(deleteDoc(doc(db(asis), 'conductores', 'cond2')));
  await assertSucceeds(deleteDoc(doc(db(admin), 'conductores', 'condoff')));
});

console.log('Conductores: pedidos asignados');
await env.withSecurityRulesDisabled(async (c) => {
  await setDoc(doc(c.firestore(), 'conductores', 'condoff'), { nombre: 'Inactivo', activo: false, vehiculo: { tipo: 'moto' } });
  await setDoc(doc(c.firestore(), 'pedidos', 'p3'), pedidoBase({ estado: 'confirmado', historial: H('confirmado'), noLeidoCliente: 0, noLeidoAdmin: 0 }));
});
await t('asistente asigna el pedido a la cuenta del conductor', () => assertSucceeds(updateDoc(doc(db(asis), 'pedidos', 'p3'), { estado: 'asignado', conductorId: 'cond', asignado: { conductor: 'José', conductorId: 'cond' }, historial: [...H('confirmado'), ...H('asignado')] })));
await t('conductor lee su pedido', () => assertSucceeds(getDoc(doc(db(cond), 'pedidos', 'p3'))));
await t('conductor consulta sus pedidos', async () => {
  const { query, where } = await import('firebase/firestore');
  await assertSucceeds(getDocs(query(collection(db(cond), 'pedidos'), where('conductorId', '==', 'cond'))));
});
await t('otro conductor no lo lee', () => assertFails(getDoc(doc(db(cond2), 'pedidos', 'p3'))));
await t('conductor no lee el chat del cliente', () => assertFails(getDocs(collection(db(cond), 'pedidos', 'p3', 'mensajes'))));
const avanzar = (ctx, estado, n, extra = {}) => {
  const b = writeBatch(db(ctx));
  b.update(doc(db(ctx), 'pedidos', 'p3'), { estado, historial: [...H('confirmado'), ...H('asignado'), ...Array.from({ length: n }, () => H(estado)[0])], noLeidoCliente: n, noLeidoAdmin: n, ultimo: { texto: estado }, ...extra });
  b.set(doc(collection(db(ctx), 'pedidos', 'p3', 'mensajes')), { de: 'sistema', tipo: 'estado', uid: ctx === cond ? 'cond' : 'cond2', texto: estado });
  return b.commit();
};
await t('conductor no salta directo a completado', () => assertFails(avanzar(cond, 'completado', 1)));
await t('conductor no cancela', () => assertFails(avanzar(cond, 'cancelado', 1)));
await t('otro conductor no lo avanza', () => assertFails(avanzar(cond2, 'en_camino', 1)));
await t('conductor: en camino', () => assertSucceeds(avanzar(cond, 'en_camino', 1)));
await t('conductor no cambia el precio', () => assertFails(updateDoc(doc(db(cond), 'pedidos', 'p3'), { cotizacion: { monto: 99 } })));
await t('conductor: en curso', () => assertSucceeds(avanzar(cond, 'en_curso', 2)));
await t('conductor no completa sin ubicación', () => assertFails(avanzar(cond, 'completado', 3, { completado: new Date() })));
await t('conductor no completa lejos del destino (2 km)', () => assertFails(avanzar(cond, 'completado', 3, { completado: new Date(), finPos: { lat: 5.678, lng: -67.62, prec: 10, dist: 2000 } })));
await t('conductor no completa en la recogida si hay entrega', () => assertFails(avanzar(cond, 'completado', 3, { completado: new Date(), finPos: { lat: 5.666, lng: -67.588, prec: 10, dist: 3600 } })));
await t('conductor completa al llegar al destino', () => assertSucceeds(avanzar(cond, 'completado', 3, { completado: new Date(), finPos: { lat: 5.6605, lng: -67.6203, prec: 10, dist: 60 } })));
await t('conductor no escribe como equipo', () => assertFails(addDoc(collection(db(cond), 'pedidos', 'p3', 'mensajes'), { de: 'equipo', uid: 'cond', tipo: 'texto', texto: 'x' })));
await env.withSecurityRulesDisabled(async (c) => {
  await setDoc(doc(c.firestore(), 'pedidos', 'p4'), pedidoBase({ estado: 'asignado', conductorId: 'condoff', historial: H('asignado') }));
});
await t('conductor desactivado no ve su pedido', () => assertFails(getDoc(doc(db(condOff), 'pedidos', 'p4'))));
await t('conductor desactivado no cambia su disponibilidad', () => assertFails(updateDoc(doc(db(condOff), 'conductores', 'condoff'), { disponible: true })));

console.log(`\n${ok} pasaron, ${fail} fallaron`);
await env.cleanup();
process.exit(fail ? 1 : 0);
