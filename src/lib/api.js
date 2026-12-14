import {
  doc, getDoc, getDocFromServer, setDoc, updateDoc, addDoc, deleteDoc, collection, query, where, orderBy, limit, onSnapshot,
  serverTimestamp, writeBatch, Timestamp, increment, arrayUnion, getDocs
} from 'firebase/firestore';
import {
  createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, sendPasswordResetEmail, updateProfile, onIdTokenChanged,
  getAuth, connectAuthEmulator, updatePassword, EmailAuthProvider, reauthenticateWithCredential
} from 'firebase/auth';
import { initializeApp, deleteApp } from 'firebase/app';
import { app, auth, db, USE_EMU } from './firebase.js';
import { TARIFAS_BASE, RESPUESTAS_BASE, ESTADOS, metodoTxt } from './servicios.js';
import { enMoneda, tasas } from './moneda.js';

const snapList = (s) => s.docs.map((d) => ({ id: d.id, ...d.data() }));

function friendly(e) {
  const m = {
    'auth/invalid-credential': 'Correo o contraseña incorrectos',
    'auth/wrong-password': 'Correo o contraseña incorrectos',
    'auth/user-not-found': 'No existe una cuenta con ese correo',
    'auth/email-already-in-use': 'Ya existe una cuenta con ese correo. Inicia sesión.',
    'auth/weak-password': 'La contraseña debe tener al menos 6 caracteres',
    'auth/invalid-email': 'El correo no es válido',
    'auth/too-many-requests': 'Demasiados intentos. Espera un momento.',
    'auth/network-request-failed': 'Sin conexión a internet',
    'auth/requires-recent-login': 'Por seguridad, vuelve a iniciar sesión e inténtalo de nuevo',
    'permission-denied': 'Operación no permitida'
  };
  const err = new Error(m[e.code] || e.message || 'Ocurrió un error');
  err.code = e.code;
  return err;
}
export const wrap = (fn) => async (...a) => { try { return await fn(...a); } catch (e) { throw friendly(e); } };

// ---------- Sesión ----------
export const login = wrap(async (email, pass) => signInWithEmailAndPassword(auth, await correoAcceso(email), pass));
export const logout = () => signOut(auth);
export const resetPassword = wrap((email) => sendPasswordResetEmail(auth, email.trim()));
export const cambiarClave = wrap(async (actual, nueva) => {
  const u = auth.currentUser;
  await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email, actual));
  await updatePassword(u, nueva);
});

/** Espera a que Firestore use la sesión recién creada (evita perder la primera escritura). */
function esperarSesion(uid) {
  return new Promise((res) => {
    const un = onIdTokenChanged(auth, (u) => { if (u?.uid === uid) { un(); setTimeout(res, 300); } });
  });
}

export async function guardarPerfil(uid, data) {
  for (let i = 0; i < 3; i++) {
    try {
      await setDoc(doc(db, 'users', uid), { ...data, pedidos: 0, creado: serverTimestamp() });
      if ((await getDocFromServer(doc(db, 'users', uid))).exists()) return;
    } catch (e) {
      if (i === 2) throw e;
    }
    await new Promise((r) => setTimeout(r, 600 * (i + 1)));
  }
  throw new Error('No se pudo guardar tu perfil. Revisa tu conexión e inténtalo de nuevo.');
}

// Mientras se crea la cuenta y su perfil, la app espera (evita mostrar "Completa tu perfil" un instante).
let registrando = false;
const subsReg = new Set();
const setRegistrando = (v) => { registrando = v; subsReg.forEach((f) => f()); };
export const registroEnCurso = { get: () => registrando, sub: (f) => { subsReg.add(f); return () => subsReg.delete(f); } };

export const register = wrap(async ({ nombre, telefono, email, pass, cedula }) => {
  setRegistrando(true);
  try {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), pass);
    await esperarSesion(cred.user.uid);
    updateProfile(cred.user, { displayName: nombre }).catch(() => {});
    await guardarPerfil(cred.user.uid, { nombre: nombre.trim(), telefono: telefono.trim(), email: email.trim().toLowerCase(), cedula: (cedula || '').trim() });
    return cred.user;
  } finally {
    setRegistrando(false);
  }
});

export const updateUser = wrap((uid, data) => updateDoc(doc(db, 'users', uid), { ...data, actualizado: serverTimestamp() }));
export const watchUser = (uid, cb) => onSnapshot(doc(db, 'users', uid), (s) => cb(s.exists() ? { id: s.id, ...s.data() } : null), () => cb(null));

// ---------- Configuración ----------
export const CONFIG_BASE = {
  tasaBCV: 0,
  tasaCOP: 0,
  tasaCOPAuto: true,
  whatsapp: '',
  telefono: '',
  instagram: '',
  horario: 'Lunes a domingo · 7:00 a. m. a 9:00 p. m.',
  abierto: true,
  aviso: '',
  direccion: 'Avenida Perimetral (Avenida Transversal), frente a la U.E.N. Félix Solano, Sector El Escondido 1, Parroquia Luis Alberto Gómez, Puerto Ayacucho, estado Amazonas, ZP 7101.',
  rif: 'J-50890548-2',
  pagoMovil: { banco: '', telefono: '', documento: 'J-50890548-2', titular: 'Mandaditos' },
  transferencia: { banco: '', cuenta: '', titular: 'Mandaditos', documento: 'J-50890548-2' },
  pagoCOP: { banco: 'Nequi', numero: '', titular: 'Mandaditos' },
  otrosPagos: '',
  tarifas: TARIFAS_BASE,
  respuestas: RESPUESTAS_BASE
};
export function mergeConfig(c = {}) {
  return {
    ...CONFIG_BASE, ...c,
    pagoMovil: { ...CONFIG_BASE.pagoMovil, ...(c.pagoMovil || {}) },
    transferencia: { ...CONFIG_BASE.transferencia, ...(c.transferencia || {}) },
    tarifas: { ...TARIFAS_BASE, ...(c.tarifas || {}) },
    respuestas: c.respuestas?.length ? c.respuestas : RESPUESTAS_BASE
  };
}
export const watchConfig = (cb) => onSnapshot(doc(db, 'config', 'general'), (s) => cb(mergeConfig(s.data() || {})), () => cb(mergeConfig({})));
export const saveConfig = wrap((data) => setDoc(doc(db, 'config', 'general'), { ...data, actualizado: serverTimestamp() }, { merge: true }));

/** Señal de "equipo en línea" (la escribe el panel cada minuto). */
export const watchPresencia = (cb) => onSnapshot(doc(db, 'config', 'presencia'), (s) => cb(s.data() || {}), () => cb({}));
export const latidoEquipo = (nombre) => setDoc(doc(db, 'config', 'presencia'), { visto: serverTimestamp(), nombre }, { merge: true }).catch(() => {});

// ---------- Pedidos ----------
const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const codigo = () => `MD-${Array.from({ length: 5 }, () => ABC[Math.floor(Math.random() * ABC.length)]).join('')}`;
const hito = (estado, por) => ({ e: estado, at: Timestamp.now(), por: por || '' });

export const crearPedido = wrap(async (u, data) => {
  const ref = doc(collection(db, 'pedidos'));
  const b = writeBatch(db);
  const resumen = `Nueva solicitud ${data.servicioNombre}`;
  b.set(ref, {
    ...data,
    codigo: codigo(),
    clienteId: u.uid,
    cliente: { nombre: u.nombre, telefono: u.telefono, email: u.email || '' },
    estado: 'nuevo',
    historial: [hito('nuevo', u.nombre)],
    noLeidoAdmin: 1,
    noLeidoCliente: 0,
    ultimo: { texto: resumen, de: 'cliente', at: Timestamp.now() },
    creado: serverTimestamp(),
    actualizado: serverTimestamp()
  });
  b.update(doc(db, 'users', u.uid), { pedidos: increment(1), ultimoPedido: serverTimestamp() });
  await b.commit();
  return ref.id;
});

export const watchPedido = (id, cb) => onSnapshot(doc(db, 'pedidos', id), (s) => cb(s.exists() ? { id: s.id, ...s.data() } : null), () => cb(null));
export const watchMisPedidos = (uid, cb, n = 60) =>
  onSnapshot(query(collection(db, 'pedidos'), where('clienteId', '==', uid), orderBy('creado', 'desc'), limit(n)), (s) => cb(snapList(s)), () => cb([]));
/** Bandeja del equipo: los más recientes por última actividad. */
export const watchBandeja = (cb, n = 200) =>
  onSnapshot(query(collection(db, 'pedidos'), orderBy('actualizado', 'desc'), limit(n)), (s) => cb(snapList(s)), () => cb([]));
export const pedidosDesde = async (desde) =>
  snapList(await getDocs(query(collection(db, 'pedidos'), where('creado', '>=', Timestamp.fromDate(desde)), orderBy('creado', 'desc'), limit(2000))));

// ---------- Chat ----------
export const watchMensajes = (pid, cb) =>
  onSnapshot(query(collection(db, 'pedidos', pid, 'mensajes'), orderBy('creado', 'asc'), limit(500)), { includeMetadataChanges: true },
    (s) => cb(s.docs.map((d) => ({ id: d.id, pendiente: d.metadata.hasPendingWrites, ...d.data() }))), () => cb([]));

const corto = (t = '', n = 90) => (t.length > n ? `${t.slice(0, n - 1)}…` : t);

/** Mensaje del cliente. */
export const enviarCliente = wrap(async (p, u, { texto = '', img = '', tipo = 'texto', extra = {} }) => {
  const b = writeBatch(db);
  b.set(doc(collection(db, 'pedidos', p.id, 'mensajes')), { de: 'cliente', uid: u.uid, autor: u.nombre, tipo, texto, ...(img ? { img } : {}), ...extra, creado: serverTimestamp() });
  b.update(doc(db, 'pedidos', p.id), {
    noLeidoAdmin: increment(1), noLeidoCliente: 0,
    ultimo: { texto: corto(img && !texto ? '📷 Foto' : texto), de: 'cliente', at: Timestamp.now() },
    actualizado: serverTimestamp()
  });
  await b.commit();
});
/** El cliente cambia la moneda / método de pago; queda un aviso en el chat para la asistente. */
export const cambiarMonedaCliente = wrap(async (p, u, moneda, pago) => {
  const nombres = { usd: 'dólares', cop: 'pesos colombianos', ves: 'bolívares' };
  const texto = `Ahora pagaré en ${nombres[moneda]} (${metodoTxt(pago)}).`;
  const b = writeBatch(db);
  b.set(doc(collection(db, 'pedidos', p.id, 'mensajes')), { de: 'cliente', uid: u.uid, autor: u.nombre, tipo: 'evento', texto, creado: serverTimestamp() });
  b.update(doc(db, 'pedidos', p.id), {
    moneda, pago, noLeidoAdmin: increment(1), noLeidoCliente: 0,
    ultimo: { texto, de: 'cliente', at: Timestamp.now() }, actualizado: serverTimestamp()
  });
  await b.commit();
  return true;
});
export const leidoCliente = (pid) => updateDoc(doc(db, 'pedidos', pid), { noLeidoCliente: 0 }).catch(() => {});

/** Mensaje del equipo (asistente). `cambios` se aplican al pedido en la misma escritura. */
export const enviarEquipo = wrap(async (p, staff, { texto = '', img = '', tipo = 'texto', extra = {} }, cambios = {}) => {
  const b = writeBatch(db);
  b.set(doc(collection(db, 'pedidos', p.id, 'mensajes')), { de: 'equipo', uid: staff.uid, autor: staff.nombre, tipo, texto, ...(img ? { img } : {}), ...extra, creado: serverTimestamp() });
  b.update(doc(db, 'pedidos', p.id), {
    noLeidoCliente: increment(1), noLeidoAdmin: 0,
    ultimo: { texto: corto(img && !texto ? '📷 Foto' : texto), de: 'equipo', at: Timestamp.now() },
    actualizado: serverTimestamp(),
    ...(p.atendidoPor ? {} : { atendidoPor: { uid: staff.uid, nombre: staff.nombre } }),
    ...(p.estado === 'nuevo' && !cambios.estado ? { estado: 'en_atencion', historial: arrayUnion(hito('en_atencion', staff.nombre)) } : {}),
    ...cambios
  });
  await b.commit();
});
export const leidoEquipo = (pid) => updateDoc(doc(db, 'pedidos', pid), { noLeidoAdmin: 0 }).catch(() => {});

/** Nota del sistema en el chat (cambios de estado). */
function eventoCliente(b, pid, u, texto) {
  b.set(doc(collection(db, 'pedidos', pid, 'mensajes')), { de: 'cliente', uid: u.uid, autor: u.nombre, tipo: 'evento', texto, creado: serverTimestamp() });
}
function notaSistema(b, pid, texto) {
  b.set(doc(collection(db, 'pedidos', pid, 'mensajes')), { de: 'sistema', tipo: 'estado', texto, creado: serverTimestamp() });
}

// ---------- Acciones del cliente ----------
export const aceptarCotizacion = wrap(async (p, u) => {
  const b = writeBatch(db);
  b.update(doc(db, 'pedidos', p.id), {
    estado: 'confirmado', historial: arrayUnion(hito('confirmado', u.nombre)), aceptado: serverTimestamp(),
    noLeidoAdmin: increment(1), ultimo: { texto: '✅ Aceptó la cotización', de: 'cliente', at: Timestamp.now() }, actualizado: serverTimestamp()
  });
  eventoCliente(b, p.id, u, 'Aceptó la cotización ✅');
  await b.commit();
});
export const pedirAjuste = wrap(async (p, u, motivo) => {
  const b = writeBatch(db);
  b.update(doc(db, 'pedidos', p.id), {
    estado: 'en_atencion', historial: arrayUnion(hito('en_atencion', u.nombre)),
    noLeidoAdmin: increment(1), ultimo: { texto: `↩️ Pidió ajustar: ${corto(motivo, 60)}`, de: 'cliente', at: Timestamp.now() }, actualizado: serverTimestamp()
  });
  b.set(doc(collection(db, 'pedidos', p.id, 'mensajes')), { de: 'cliente', uid: u.uid, autor: u.nombre, tipo: 'texto', texto: `Quisiera ajustar la cotización: ${motivo}`, creado: serverTimestamp() });
  await b.commit();
});
export const cancelarCliente = wrap(async (p, u, motivo) => {
  const b = writeBatch(db);
  b.update(doc(db, 'pedidos', p.id), {
    estado: 'cancelado', historial: arrayUnion(hito('cancelado', u.nombre)), motivoCancelacion: motivo || 'Cancelado por el cliente', canceladoPor: 'cliente',
    noLeidoAdmin: increment(1), ultimo: { texto: '❌ Canceló la solicitud', de: 'cliente', at: Timestamp.now() }, actualizado: serverTimestamp()
  });
  eventoCliente(b, p.id, u, `Canceló la solicitud${motivo ? `: ${motivo}` : ''}`);
  await b.commit();
});
export const calificar = wrap((p, estrellas, comentario) => updateDoc(doc(db, 'pedidos', p.id), {
  calificacion: estrellas, comentario: (comentario || '').slice(0, 500), noLeidoAdmin: increment(1),
  ultimo: { texto: `⭐ Calificó con ${estrellas} estrella${estrellas === 1 ? '' : 's'}`, de: 'cliente', at: Timestamp.now() }, actualizado: serverTimestamp()
}));

// ---------- Acciones del equipo ----------
export const tomarPedido = wrap(async (p, staff) => {
  const b = writeBatch(db);
  b.update(doc(db, 'pedidos', p.id), {
    atendidoPor: { uid: staff.uid, nombre: staff.nombre },
    ...(p.estado === 'nuevo' ? { estado: 'en_atencion', historial: arrayUnion(hito('en_atencion', staff.nombre)) } : {}),
    actualizado: serverTimestamp()
  });
  notaSistema(b, p.id, `${staff.nombre} está atendiendo tu solicitud.`);
  await b.commit();
});

export const enviarCotizacion = wrap(async (p, staff, cot) => {
  const m = cot.moneda || 'usd';
  const lineas = [`💰 Precio: ${enMoneda(cot.monto, m, tasas(null, cot))}${m !== 'usd' ? ` (${enMoneda(cot.monto, 'usd')})` : ''}`];
  await enviarEquipo(p, staff, { tipo: 'cotizacion', texto: lineas.join('\n'), extra: { cotizacion: cot } }, {
    cotizacion: { ...cot, enviada: Timestamp.now(), por: staff.nombre },
    ...(cot.moneda ? { moneda: cot.moneda, pago: cot.metodo } : {}),
    estado: 'cotizado', historial: arrayUnion(hito('cotizado', staff.nombre))
  });
});

export const asignarVehiculo = wrap(async (p, staff, asig) => {
  await enviarEquipo(p, staff, { tipo: 'asignacion', texto: `🚚 Vehículo asignado: ${asig.vehiculoTxt || ''} ${asig.placa ? `· ${asig.placa}` : ''}`.trim(), extra: { asignado: asig } }, {
    asignado: { ...asig, at: Timestamp.now() },
    conductorId: asig.conductorId || null,
    ...(['nuevo', 'en_atencion', 'cotizado', 'confirmado'].includes(p.estado) ? { estado: 'asignado', historial: arrayUnion(hito('asignado', staff.nombre)) } : {})
  });
});

export const cambiarEstado = wrap(async (p, staff, estado, nota) => {
  const b = writeBatch(db);
  b.update(doc(db, 'pedidos', p.id), {
    estado, historial: arrayUnion(hito(estado, staff.nombre)), actualizado: serverTimestamp(), noLeidoCliente: increment(1),
    ultimo: { texto: `Estado: ${ESTADOS[estado]?.t || estado}`, de: 'equipo', at: Timestamp.now() },
    ...(estado === 'completado' ? { completado: serverTimestamp() } : {}),
    ...(estado === 'cancelado' ? { canceladoPor: 'equipo', motivoCancelacion: nota || 'Cancelado por Mandaditos' } : {})
  });
  notaSistema(b, p.id, nota || `${ESTADOS[estado]?.t}: ${ESTADOS[estado]?.d}`);
  await b.commit();
});

export const actualizarPedido = wrap((pid, data) => updateDoc(doc(db, 'pedidos', pid), { ...data, actualizado: serverTimestamp() }));
export const notaInterna = wrap((pid, nota) => updateDoc(doc(db, 'pedidos', pid), { notaInterna: nota }));

// ---------- Clientes ----------
export const watchClientes = (cb, n = 500) => onSnapshot(query(collection(db, 'users'), orderBy('creado', 'desc'), limit(n)), (s) => cb(snapList(s)), () => cb([]));
export const bloquearCliente = wrap((uid, bloqueado) => updateDoc(doc(db, 'users', uid), { bloqueado }));

// ---------- Conductores (cuentas creadas por el equipo; ficha completa del conductor y su vehículo) ----------
export const DOMINIO_CONDUCTOR = 'conductor.mandaditos.app';
export const soloDigitos = (x) => String(x || '').replace(/\D/g, '');
/** El conductor entra con su cédula: se traduce a su correo de acceso. */
export async function correoAcceso(entrada) {
  const t = String(entrada || '').trim().toLowerCase();
  if (t.includes('@')) return t;
  const d = soloDigitos(t);
  if (d.length < 5) return t;
  try { const s = await getDoc(doc(db, 'accesos', d)); if (s.exists() && s.data().email) return s.data().email; } catch { /* sin acceso */ }
  return `${d}@${DOMINIO_CONDUCTOR}`;
}

export const watchConductores = (cb) => onSnapshot(query(collection(db, 'conductores'), orderBy('nombre')), (s) => cb(snapList(s).filter((c) => !c.eliminado && !c.reemplazadoPor)), () => cb([]));
export const watchConductor = (uid, cb) => onSnapshot(doc(db, 'conductores', uid), (s) => cb(s.exists() ? { id: s.id, ...s.data() } : null), () => cb(null));
export const getDocsConductor = async (uid) => { const s = await getDoc(doc(db, 'conductores', uid, 'privado', 'documentos')); return s.exists() ? s.data() : {}; };
export const sumarServicioConductor = (id) => updateDoc(doc(db, 'conductores', id), { servicios: increment(1) }).catch(() => {});
export const disponibleConductor = wrap((uid, disponible) => updateDoc(doc(db, 'conductores', uid), { disponible, visto: serverTimestamp() }));
/** Posición GPS del conductor para el mapa en vivo del panel. */
export const enviarPosicion = (uid, p) => updateDoc(doc(db, 'conductores', uid), {
  pos: { lat: Math.round(p.lat * 1e6) / 1e6, lng: Math.round(p.lng * 1e6) / 1e6, prec: Math.round(p.prec || 0), t: serverTimestamp() },
  visto: serverTimestamp()
}).catch(() => {});

/** Instancia secundaria para crear cuentas sin cerrar la sesión del equipo. */
async function conInstancia(fn) {
  const sec = initializeApp(app.options, `sec-${Date.now()}`);
  try {
    const a2 = getAuth(sec);
    if (USE_EMU) connectAuthEmulator(a2, `http://${location.hostname || '127.0.0.1'}:9099`, { disableWarnings: true });
    const r = await fn(a2);
    await signOut(a2).catch(() => {});
    return r;
  } finally {
    deleteApp(sec).catch(() => {});
  }
}

/**
 * Crea la cuenta del conductor: usuario = su cédula (o un correo real si se indica) y la contraseña que define el equipo.
 * `ficha` = datos visibles en el panel · `docs` = fotos de documentos (subdocumento privado).
 */
export const crearConductor = wrap(async ({ ficha, docs, acceso, staff }) => {
  const ced = soloDigitos(ficha.cedula);
  if (ced.length < 5) throw new Error('Escribe la cédula del conductor');
  const email = acceso.tipo === 'correo' ? acceso.email.trim().toLowerCase() : `${ced}@${DOMINIO_CONDUCTOR}`;
  const prev = await getDoc(doc(db, 'accesos', ced)).catch(() => null);
  if (prev?.exists()) throw new Error('Ya existe un conductor con esa cédula.');
  const uid = await conInstancia(async (a2) => {
    const cred = await createUserWithEmailAndPassword(a2, email, acceso.pass).catch((e) => {
      if (e.code === 'auth/email-already-in-use') throw new Error(acceso.tipo === 'correo' ? 'Ese correo ya tiene una cuenta en Mandaditos.' : 'Ya existe una cuenta con esa cédula.');
      throw e;
    });
    await updateProfile(cred.user, { displayName: ficha.nombre }).catch(() => {});
    return cred.user.uid;
  });
  const b = writeBatch(db);
  b.set(doc(db, 'conductores', uid), {
    ...ficha, cedulaNum: ced, activo: true, disponible: true, servicios: 0,
    acceso: { tipo: acceso.tipo, email, usuario: acceso.tipo === 'correo' ? email : ficha.cedula },
    creado: serverTimestamp(), creadoPor: staff.nombre, actualizado: serverTimestamp()
  });
  b.set(doc(db, 'conductores', uid, 'privado', 'documentos'), { ...docs, actualizado: serverTimestamp() });
  b.set(doc(db, 'accesos', ced), { email, uid });
  await b.commit();
  return uid;
});

export const guardarConductor = wrap(async (uid, ficha, docs) => {
  const b = writeBatch(db);
  b.update(doc(db, 'conductores', uid), { ...ficha, actualizado: serverTimestamp() });
  if (docs) b.set(doc(db, 'conductores', uid, 'privado', 'documentos'), { ...docs, actualizado: serverTimestamp() }, { merge: true });
  await b.commit();
});

/** Enlace de nueva contraseña (solo si el acceso es un correo real). */
export const enviarClaveConductor = wrap((email) => sendPasswordResetEmail(auth, email));

/**
 * Nuevo acceso cuando el conductor olvidó la contraseña y entra con cédula: crea otra cuenta,
 * mueve la ficha y sus pedidos activos, y desactiva la anterior. Sigue entrando con la misma cédula.
 */
export const nuevoAccesoConductor = wrap(async (c, pass, staff) => {
  const ced = c.cedulaNum || soloDigitos(c.cedula);
  const email = `${ced}.${Date.now().toString(36)}@${DOMINIO_CONDUCTOR}`;
  const uid = await conInstancia(async (a2) => (await createUserWithEmailAndPassword(a2, email, pass)).user.uid);
  const docs = await getDocsConductor(c.id);
  const { id, ...ficha } = c; // eslint-disable-line no-unused-vars
  const b = writeBatch(db);
  b.set(doc(db, 'conductores', uid), { ...ficha, activo: true, acceso: { ...c.acceso, email }, actualizado: serverTimestamp(), accesoRenovado: serverTimestamp(), renovadoPor: staff.nombre });
  b.set(doc(db, 'conductores', uid, 'privado', 'documentos'), docs);
  b.update(doc(db, 'conductores', c.id), { activo: false, reemplazadoPor: uid, actualizado: serverTimestamp() });
  b.set(doc(db, 'accesos', ced), { email, uid });
  const suyos = await getDocs(query(collection(db, 'pedidos'), where('conductorId', '==', c.id)));
  suyos.docs.filter((d) => ['asignado', 'en_camino', 'en_curso'].includes(d.data().estado))
    .forEach((d) => b.update(d.ref, { conductorId: uid, 'asignado.conductorId': uid }));
  await b.commit();
  return uid;
});

/** Retira al conductor: la cuenta queda sin acceso y su ficha deja de aparecer. */
export const borrarConductor = wrap(async (c) => {
  const b = writeBatch(db);
  b.delete(doc(db, 'conductores', c.id, 'privado', 'documentos'));
  b.update(doc(db, 'conductores', c.id), { activo: false, eliminado: true, actualizado: serverTimestamp() });
  const ced = c.cedulaNum || soloDigitos(c.cedula);
  if (ced) b.delete(doc(db, 'accesos', ced));
  await b.commit();
});

// ---------- Panel del conductor ----------
export const watchPedidosConductor = (uid, cb, n = 80) =>
  onSnapshot(query(collection(db, 'pedidos'), where('conductorId', '==', uid), orderBy('actualizado', 'desc'), limit(n)), (s) => cb(snapList(s)), () => cb([]));

/** El conductor avanza su servicio: asignado → en camino → en curso → completado. */
export const avanzarConductor = wrap(async (p, c, estado, finPos) => {
  const b = writeBatch(db);
  const t = ESTADOS[estado]?.t || estado;
  const n = c.nombre.split(' ')[0];
  b.update(doc(db, 'pedidos', p.id), {
    estado, historial: arrayUnion(hito(estado, `${c.nombre} (conductor)`)), actualizado: serverTimestamp(),
    noLeidoCliente: increment(1), noLeidoAdmin: increment(1),
    ultimo: { texto: `Estado: ${t}`, de: 'conductor', at: Timestamp.now() },
    ...(estado === 'completado' ? { completado: serverTimestamp(), finPos: { lat: finPos.lat, lng: finPos.lng, prec: Math.round(finPos.prec || 0), dist: Math.round(finPos.dist || 0) } } : {})
  });
  b.set(doc(collection(db, 'pedidos', p.id, 'mensajes')), {
    de: 'sistema', tipo: 'estado', uid: c.id,
    texto: { en_camino: `${n} va en camino al punto de recogida.`, en_curso: `${n} ya tiene tu pedido y va en ruta.`, completado: 'Servicio completado. ¡Gracias por elegir Mandaditos!' }[estado] || t,
    creado: serverTimestamp()
  });
  await b.commit();
  return true;
});

// ---------- Equipo (administradores y asistentes) ----------
export const watchEquipo = (cb) => onSnapshot(collection(db, 'admins'), (s) => cb(snapList(s)), () => cb([]));
export const getStaff = async (uid) => { const s = await getDoc(doc(db, 'admins', uid)); return s.exists() ? { id: s.id, ...s.data() } : null; };
export const actualizarStaff = wrap((uid, data) => updateDoc(doc(db, 'admins', uid), data));

/** Crea la cuenta de una asistente sin cerrar la sesión del administrador (instancia secundaria de Firebase). */
export const crearAsistente = wrap(async ({ nombre, email, pass, rol }) => {
  const uid = await conInstancia(async (a2) => {
    const cred = await createUserWithEmailAndPassword(a2, email.trim(), pass);
    await updateProfile(cred.user, { displayName: nombre }).catch(() => {});
    return cred.user.uid;
  });
  await setDoc(doc(db, 'admins', uid), { nombre: nombre.trim(), email: email.trim().toLowerCase(), rol: rol || 'asistente', activo: true, creado: serverTimestamp() });
  return uid;
});
