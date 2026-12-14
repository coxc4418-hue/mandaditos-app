// Prepara un proyecto: cuenta de administrador, asistente, cliente demo, configuración y conductores de ejemplo (con cuenta).
// Uso:  node scripts/seed.mjs          -> producción
//       node scripts/seed.mjs --emu    -> emuladores (demo-mandaditos)
// Es idempotente: si las cuentas existen, solo inicia sesión y completa lo que falte.
import { initializeApp, deleteApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, connectAuthEmulator, updateProfile } from 'firebase/auth';
import { getFirestore, doc, setDoc, getDoc, serverTimestamp, connectFirestoreEmulator } from 'firebase/firestore';
import { firebaseConfig } from '../src/firebase-config.js';
import { TARIFAS_BASE, RESPUESTAS_BASE } from '../src/lib/servicios.js';

const EMU = process.argv.includes('--emu');
const cfg = EMU ? { ...firebaseConfig, projectId: 'demo-mandaditos', apiKey: 'demo-key' } : firebaseConfig;
export const CUENTAS = {
  admin: { email: 'admin@mandaditos.app', pass: process.env.MANDADITOS_ADMIN_PASS || 'CHANGE_ME_ADMIN_PASS', nombre: 'Administración' },
  asistente: { email: 'asistente@mandaditos.app', pass: process.env.MANDADITOS_ASISTENTE_PASS || 'CHANGE_ME_ASISTENTE_PASS', nombre: 'Andrea (Asistente)' },
  cliente: { email: 'cliente@mandaditos.app', pass: process.env.MANDADITOS_CLIENTE_PASS || 'CHANGE_ME_CLIENTE_PASS', nombre: 'María Pérez', telefono: '0414-5550101', cedula: 'V-20111222' }
};
export const CLAVE_CONDUCTORES = process.env.MANDADITOS_CONDUCTOR_PASS || 'CHANGE_ME_CONDUCTOR_PASS';
const en = (dias) => new Date(Date.now() + dias * 864e5).toLocaleDateString('en-CA');
export const CONDUCTORES = [
  {
    nombre: 'José Yanes', cedula: 'V-15333444', telefono: '0414-5550303', telefono2: '', email: '', fechaNac: '1986-04-12',
    direccion: 'Calle Principal, casa 12, frente a la bodega La Esperanza', sector: 'Barrio Unión', licenciaGrado: '3ra', licenciaVence: en(400), certMedicoVence: en(200),
    emergencia: { nombre: 'Carmen Yanes', parentesco: 'Esposa', telefono: '0416-5551111' }, pagoMovil: { banco: '0102 Venezuela', telefono: '0414-5550303', cedula: 'V-15333444' },
    vehiculo: { tipo: 'moto_carga', marca: 'Haojue', modelo: 'Motocarro 200', anio: '2021', color: 'Azul', placa: 'AD12FG', serialCarroceria: '8HJMC2001MA00123', serialMotor: 'HJ200-77812', capacidad: '500 kg', propiedad: 'propio', titular: '', foto: '' },
    rcvAseguradora: 'Seguros La Previsora', rcvPoliza: 'RCV-778812', rcvVence: en(20), trimestreVence: en(60), zonas: 'Puerto Ayacucho completo', horario: 'Lunes a sábado, 7 a. m. a 6 p. m.', notas: 'Conductor de ejemplo.'
  },
  {
    nombre: 'Luis Herrera', cedula: 'V-18444555', telefono: '0416-5550202', telefono2: '', email: '', fechaNac: '1992-09-03',
    direccion: 'Av. Orinoco, residencias El Parque, apto 3B', sector: 'Centro', licenciaGrado: '2da', licenciaVence: en(700), certMedicoVence: en(300),
    emergencia: { nombre: 'Rosa Herrera', parentesco: 'Madre', telefono: '0414-5552222' }, pagoMovil: { banco: '0134 Banesco', telefono: '0416-5550202', cedula: 'V-18444555' },
    vehiculo: { tipo: 'moto', marca: 'Bera', modelo: 'BR 150', anio: '2022', color: 'Roja', placa: 'AC45DE', serialCarroceria: '', serialMotor: '', capacidad: '1 pasajero / 20 kg', propiedad: 'propio', titular: '', foto: '' },
    rcvAseguradora: 'Seguros Caracas', rcvPoliza: 'RCV-102030', rcvVence: en(150), trimestreVence: en(45), zonas: 'Centro y Alto Carinagua', horario: 'Todos los días, 8 a. m. a 9 p. m.', notas: 'Conductor de ejemplo.'
  },
  {
    nombre: 'Carlos Rodríguez', cedula: 'V-14222333', telefono: '0424-5550404', telefono2: '0414-5550405', email: '', fechaNac: '1980-01-22',
    direccion: 'Urb. Simón Bolívar, calle 5, casa 22', sector: 'Simón Bolívar', licenciaGrado: '4ta', licenciaVence: en(-5), certMedicoVence: en(90),
    emergencia: { nombre: 'Ana Rodríguez', parentesco: 'Hija', telefono: '0424-5553333' }, pagoMovil: { banco: '0105 Mercantil', telefono: '0424-5550404', cedula: 'V-14222333' },
    vehiculo: { tipo: 'camioneta', marca: 'Toyota', modelo: 'Hilux', anio: '2014', color: 'Blanca', placa: 'A12BC3D', serialCarroceria: '8XA11AJ8E1234567', serialMotor: '2TR-998877', capacidad: '1 t / 4 pasajeros', propiedad: 'propio', titular: '', foto: '' },
    rcvAseguradora: 'Seguros Mercantil', rcvPoliza: 'RCV-556677', rcvVence: en(220), trimestreVence: en(70), zonas: 'Todo el estado', horario: 'Lunes a viernes', notas: 'Conductor de ejemplo (licencia vencida para ver la alerta).'
  },
  {
    nombre: 'Pedro Gómez · Transporte Orinoco', cedula: 'V-12111000', telefono: '0426-5550505', telefono2: '', email: '', fechaNac: '1975-07-30',
    direccion: 'Sector Los Lirios, galpón 3', sector: 'Los Lirios', licenciaGrado: '5ta', licenciaVence: en(500), certMedicoVence: en(25),
    emergencia: { nombre: 'Luisa Gómez', parentesco: 'Esposa', telefono: '0426-5554444' }, pagoMovil: { banco: '0102 Venezuela', telefono: '0426-5550505', cedula: 'V-12111000' },
    vehiculo: { tipo: 'autobus', marca: 'Encava', modelo: 'ENT-610', anio: '2012', color: 'Blanco', placa: 'AB123CD', serialCarroceria: '', serialMotor: '', capacidad: '32 puestos', propiedad: 'tercero', titular: 'Transporte Orinoco C.A.', foto: '' },
    rcvAseguradora: 'Seguros La Previsora', rcvPoliza: 'RCV-901122', rcvVence: en(300), trimestreVence: en(10), zonas: 'Viajes especiales en todo el estado', horario: 'Con reserva', notas: 'Conductor de ejemplo.'
  }
];

async function cuenta({ email, pass, nombre }) {
  const app = initializeApp(cfg, `s-${email}-${Date.now()}`);
  const auth = getAuth(app);
  const db = getFirestore(app);
  if (EMU) { connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); connectFirestoreEmulator(db, '127.0.0.1', 8080); }
  try { await createUserWithEmailAndPassword(auth, email, pass); console.log(`  + creada ${email}`); await updateProfile(auth.currentUser, { displayName: nombre }); }
  catch (e) {
    if (e.code !== 'auth/email-already-in-use') throw e;
    await signInWithEmailAndPassword(auth, email, pass); console.log(`  = existente ${email}`);
  }
  await new Promise((r) => setTimeout(r, 500));
  return { app, db, uid: auth.currentUser.uid };
}

async function tasaBCV() {
  try { const r = await fetch('https://ve.dolarapi.com/v1/dolares/oficial'); const j = await r.json(); return Math.round(Number(j.promedio) * 100) / 100 || 0; } catch { return 0; }
}

console.log(EMU ? 'Sembrando emuladores…' : 'Sembrando PRODUCCIÓN (mandaditos-amazonas)…');
const adm = await cuenta(CUENTAS.admin);
const cg = await getDoc(doc(adm.db, 'config', 'general'));
if (!cg.exists()) {
  await setDoc(doc(adm.db, 'config', 'general'), {
    tasaBCV: await tasaBCV(), tasaFecha: new Date(), tasaFuente: 'BCV (dolarapi)', tasaCOP: 3320, tasaCOPFecha: new Date(), tasaCOPFuente: 'inicial',
    horario: 'Lunes a domingo · 7:00 a. m. a 9:00 p. m.', abierto: true, aviso: '',
    direccion: 'Avenida Perimetral (Avenida Transversal), frente a la U.E.N. Félix Solano, Sector El Escondido 1, Parroquia Luis Alberto Gómez, Puerto Ayacucho, estado Amazonas, ZP 7101.',
    rif: 'J-50890548-2', whatsapp: '', telefono: '',
    pagoMovil: { banco: '', telefono: '', documento: 'J-50890548-2', titular: 'Mandaditos' },
    transferencia: { banco: '', cuenta: '', documento: 'J-50890548-2', titular: 'Mandaditos' },
    tarifas: TARIFAS_BASE, respuestas: RESPUESTAS_BASE, creado: serverTimestamp()
  });
  console.log('  + configuración inicial');
} else console.log('  = configuración existente');

const asis = await cuenta(CUENTAS.asistente);
await setDoc(doc(adm.db, 'admins', asis.uid), { nombre: CUENTAS.asistente.nombre, email: CUENTAS.asistente.email, rol: 'asistente', activo: true, creado: serverTimestamp() }, { merge: true });
console.log('  + asistente registrada en el equipo');

const cli = await cuenta(CUENTAS.cliente);
if (!(await getDoc(doc(cli.db, 'users', cli.uid))).exists()) {
  const c = CUENTAS.cliente;
  await setDoc(doc(cli.db, 'users', cli.uid), { nombre: c.nombre, telefono: c.telefono, email: c.email, cedula: c.cedula, pedidos: 0, creado: serverTimestamp() });
  console.log('  + perfil del cliente demo');
}

const conds = [];
for (const c of CONDUCTORES) {
  const ced = c.cedula.replace(/\D/g, '');
  const email = `${ced}@conductor.mandaditos.app`;
  const k = await cuenta({ email, pass: CLAVE_CONDUCTORES, nombre: c.nombre });
  conds.push(k);
  if (!(await getDoc(doc(adm.db, 'conductores', k.uid))).exists()) {
    await setDoc(doc(adm.db, 'conductores', k.uid), {
      ...c, cedulaNum: ced, activo: true, disponible: true, servicios: 0,
      acceso: { tipo: 'cedula', email, usuario: c.cedula }, creado: serverTimestamp(), creadoPor: 'Configuración inicial', actualizado: serverTimestamp()
    });
    await setDoc(doc(adm.db, 'conductores', k.uid, 'privado', 'documentos'), { actualizado: serverTimestamp() });
    await setDoc(doc(adm.db, 'accesos', ced), { email, uid: k.uid });
    console.log(`  + conductor ${c.nombre} (${c.cedula})`);
  }
}

for (const a of [adm, asis, cli, ...conds]) await deleteApp(a.app);
console.log('Listo.');
process.exit(0);
