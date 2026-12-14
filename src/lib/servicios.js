// Catálogo de servicios, vehículos y estados de Mandaditos.
// Las claves (id) también se validan en firestore.rules: si se agrega una, agregarla allá.
import { ShoppingBag, Package, Truck, Bus, Bike, ClipboardList } from 'lucide-react';

export const VEHICULOS = {
  moto: { id: 'moto', nombre: 'Moto', corto: 'Moto', cap: 'Paquetes pequeños, comida, documentos y compras ligeras', capViaje: '1 pasajero', acento: 'rayo' },
  moto_carga: { id: 'moto_carga', nombre: 'Moto carga', corto: 'Moto carga', cap: 'Motocarro con cajón: bultos, cajas, bombonas y mercado grande', capViaje: 'Solo carga', acento: 'caja' },
  carro: { id: 'carro', nombre: 'Carro', corto: 'Carro', cap: 'Encargos medianos o frágiles, protegidos de la lluvia', capViaje: 'Hasta 4 pasajeros', acento: 'brillo' },
  camioneta: { id: 'camioneta', nombre: 'Camioneta pick-up', corto: 'Pick-up', cap: 'Electrodomésticos, materiales y cargas voluminosas', capViaje: 'Hasta 4 pasajeros + carga', acento: 'caja' },
  van: { id: 'van', nombre: 'Van / Furgoneta', corto: 'Van', cap: 'Mercancía de comercios y traslados de grupos pequeños', capViaje: 'Hasta 12 pasajeros', acento: 'rayo' },
  camion: { id: 'camion', nombre: 'Camión 350', corto: 'Camión', cap: 'Mudanzas y fletes completos dentro del estado', capViaje: 'Solo carga', acento: 'caja' },
  autobus: { id: 'autobus', nombre: 'Autobús', corto: 'Autobús', cap: 'Viajes especiales: excursiones, eventos, delegaciones y traslados de grupos', capViaje: 'Hasta 40 pasajeros', acento: 'brillo' }
};
export const VEHICULO_IDS = Object.keys(VEHICULOS);

export const SERVICIOS = {
  delivery: {
    id: 'delivery', nombre: 'Delivery', lema: 'Compras • Envíos • Entregas', icon: ShoppingBag,
    desc: 'Compramos, buscamos y llevamos lo que necesites hasta tu puerta.',
    vehiculos: ['moto', 'moto_carga', 'carro', 'camioneta'], pide: { detalle: '¿Qué hay que buscar, comprar o entregar?', compra: true },
    ejemplo: 'Ej.: Buscar 2 pizzas en Pizzería X a nombre de Ana y llevarlas a mi casa.'
  },
  encomienda: {
    id: 'encomienda', nombre: 'Envíos y encomiendas', lema: 'De un punto a otro, seguro', icon: Package,
    desc: 'Documentos, paquetes y mercancía de punto a punto, con quién recibe.',
    vehiculos: ['moto', 'moto_carga', 'carro', 'van'], pide: { detalle: '¿Qué vamos a enviar?', recibe: true, tamano: true },
    ejemplo: 'Ej.: Un sobre con documentos. Lo recibe Carlos (0416-0000000).'
  },
  mandado: {
    id: 'mandado', nombre: 'Mandado personal', lema: 'Trámites y diligencias', icon: ClipboardList,
    desc: 'Pagos, colas, retiro de recados y diligencias por ti.',
    vehiculos: ['moto', 'carro'], pide: { detalle: '¿Qué diligencia necesitas?' },
    ejemplo: 'Ej.: Retirar un récipe en la farmacia y pagar el CANTV.'
  },
  carga: {
    id: 'carga', nombre: 'Carga y fletes', lema: 'Moto carga, pick-up y camión', icon: Truck,
    desc: 'Mudanzas, materiales, electrodomésticos y mercancía pesada.',
    vehiculos: ['moto_carga', 'camioneta', 'van', 'camion'], pide: { detalle: '¿Qué vamos a trasladar?', tamano: true, ayudantes: true },
    ejemplo: 'Ej.: Una nevera y una lavadora. Hace falta ayudante para subir.'
  },
  viaje: {
    id: 'viaje', nombre: 'Traslados', lema: 'Moto o carro, a donde vayas', icon: Bike,
    desc: 'Traslados de personas dentro de Puerto Ayacucho y a todo el estado.',
    vehiculos: ['moto', 'carro', 'camioneta', 'van'], pide: { detalle: 'Detalles del traslado (equipaje, paradas…)', pasajeros: true },
    ejemplo: 'Ej.: Ir al aeropuerto con 2 maletas.'
  },
  especial: {
    id: 'especial', nombre: 'Viajes especiales', lema: 'Autobuses y grupos', icon: Bus,
    desc: 'Excursiones, eventos, delegaciones y viajes a comunidades. Nosotros conseguimos el vehículo.',
    vehiculos: ['autobus', 'van', 'camioneta'], pide: { detalle: 'Cuéntanos del viaje (motivo, ida y vuelta, paradas…)', pasajeros: true, regreso: true },
    ejemplo: 'Ej.: Excursión del colegio a Tobogán de la Selva, ida y vuelta, 35 personas.'
  }
};
export const SERVICIO_IDS = Object.keys(SERVICIOS);

export const TAMANOS = [
  { v: 'pequeno', t: 'Pequeño', d: 'Cabe en un bolso' },
  { v: 'mediano', t: 'Mediano', d: 'Una caja o varias bolsas' },
  { v: 'grande', t: 'Grande', d: 'Bultos o varias cajas' },
  { v: 'muy_grande', t: 'Muy grande', d: 'Muebles o electrodomésticos' }
];

// Cada método pertenece a una moneda (el cliente elige primero la moneda y luego cómo paga).
export const METODOS_PAGO = [
  { v: 'efectivo_usd', t: 'Efectivo $', moneda: 'usd' },
  { v: 'zelle', t: 'Zelle', moneda: 'usd' },
  { v: 'binance', t: 'Binance / USDT', moneda: 'usd' },
  { v: 'efectivo_cop', t: 'Efectivo pesos', moneda: 'cop' },
  { v: 'nequi', t: 'Nequi / Bancolombia', moneda: 'cop' },
  { v: 'pago_movil', t: 'Pago móvil', moneda: 'ves' },
  { v: 'transferencia', t: 'Transferencia Bs', moneda: 'ves' },
  { v: 'efectivo_bs', t: 'Efectivo Bs', moneda: 'ves' }
];
export const metodoTxt = (v) => METODOS_PAGO.find((m) => m.v === v)?.t || v || '—';
export const metodosDe = (moneda) => METODOS_PAGO.filter((m) => m.moneda === moneda);
/** Moneda en la que paga el cliente: la elegida, o la del método (pedidos viejos), o dólares. */
export const monedaDe = (p) => p?.moneda || METODOS_PAGO.find((m) => m.v === (p?.cotizacion?.metodo || p?.pago))?.moneda || 'usd';

// ---------- Estados ----------
export const ESTADOS = {
  nuevo: { t: 'Recibido', d: 'Tu solicitud llegó. Una asistente te atenderá en el chat.', tone: 'gold', paso: 0 },
  en_atencion: { t: 'En atención', d: 'Una asistente está revisando tu solicitud.', tone: 'sky', paso: 1 },
  cotizado: { t: 'Cotizado', d: 'Te enviamos el precio. Acéptalo para continuar.', tone: 'gold', paso: 2 },
  confirmado: { t: 'Confirmado', d: 'Precio aceptado. Estamos asignando tu vehículo.', tone: 'ok', paso: 3 },
  asignado: { t: 'Vehículo asignado', d: 'Ya tienes conductor y vehículo asignado.', tone: 'ok', paso: 4 },
  en_camino: { t: 'En camino', d: 'El conductor va hacia el punto de recogida.', tone: 'sky', paso: 5 },
  en_curso: { t: 'En curso', d: 'Tu pedido va rumbo al destino.', tone: 'sky', paso: 6 },
  completado: { t: 'Completado', d: '¡Listo! Gracias por confiar en Mandaditos.', tone: 'ok', paso: 7 },
  cancelado: { t: 'Cancelado', d: 'Esta solicitud fue cancelada.', tone: 'bad', paso: -1 }
};
export const ESTADOS_ACTIVOS = ['nuevo', 'en_atencion', 'cotizado', 'confirmado', 'asignado', 'en_camino', 'en_curso'];
export const ESTADOS_CANCELABLES = ['nuevo', 'en_atencion', 'cotizado', 'confirmado'];
export const LINEA_TIEMPO = ['nuevo', 'cotizado', 'confirmado', 'asignado', 'en_camino', 'en_curso', 'completado'];
/** Siguiente estado operativo que el equipo puede marcar. */
export const SIGUIENTE = { confirmado: 'asignado', asignado: 'en_camino', en_camino: 'en_curso', en_curso: 'completado' };
export const SIGUIENTE_TXT = { asignado: 'Marcar asignado', en_camino: 'Conductor en camino', en_curso: 'Recogido · en ruta', completado: 'Marcar completado' };

/** Precio sugerido (solo referencia para la asistente). */
export function precioSugerido(cfg, vehiculo, km) {
  const t = cfg?.tarifas?.[vehiculo];
  if (!t || !km) return null;
  return Math.max(Number(t.minimo) || 0, (Number(t.base) || 0) + km * (Number(t.km) || 0));
}

export const TARIFAS_BASE = {
  moto: { base: 1, km: 0.35, minimo: 1.5 },
  moto_carga: { base: 3, km: 0.6, minimo: 4 },
  carro: { base: 2, km: 0.5, minimo: 3 },
  camioneta: { base: 6, km: 0.9, minimo: 10 },
  van: { base: 8, km: 1, minimo: 12 },
  camion: { base: 20, km: 1.6, minimo: 30 },
  autobus: { base: 40, km: 2.2, minimo: 60 }
};

export const RESPUESTAS_BASE = [
  '¡Hola! Gracias por escribir a Mandaditos. Ya reviso tu solicitud 😊',
  'Perfecto, en un momento te envío el precio.',
  '¿Me confirmas un punto de referencia exacto para la recogida?',
  '¿A nombre de quién retiramos y quién recibe?',
  'Tu conductor ya va en camino 🛵',
  'Pedido entregado. ¡Gracias por preferirnos!'
];

// ---------- Conductores ----------
/** Grados de licencia en Venezuela (INTT). */
export const LICENCIAS = [
  { v: '2da', t: '2.º grado', d: 'Motos' },
  { v: '3ra', t: '3.er grado', d: 'Carros y pick-up' },
  { v: '4ta', t: '4.º grado', d: 'Carga hasta 3,5 t' },
  { v: '5ta', t: '5.º grado', d: 'Carga pesada y transporte público' }
];
export const PROPIEDAD = [
  { v: 'propio', t: 'Del conductor' },
  { v: 'empresa', t: 'De Mandaditos' },
  { v: 'tercero', t: 'De un tercero' }
];
/** Documentos con fecha de vencimiento que el panel vigila. */
export const VENCIMIENTOS = [
  { k: 'licenciaVence', t: 'Licencia' },
  { k: 'certMedicoVence', t: 'Certificado médico' },
  { k: 'rcvVence', t: 'Seguro RCV' },
  { k: 'trimestreVence', t: 'Permiso / trimestre' }
];
/** 'vencido' | 'pronto' (≤30 días) | 'ok' | null */
export function estadoVence(fechaIso) {
  if (!fechaIso) return null;
  const d = (new Date(`${fechaIso}T23:59:59`) - Date.now()) / 864e5;
  return d < 0 ? 'vencido' : d <= 30 ? 'pronto' : 'ok';
}
export function alertasConductor(c) {
  return VENCIMIENTOS.map((v) => ({ ...v, fecha: c?.[v.k], estado: estadoVence(c?.[v.k]) })).filter((v) => v.estado === 'vencido' || v.estado === 'pronto');
}
