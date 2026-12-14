// Almacén mínimo compartido (sin dependencias) con la lista de pedidos del cliente.
import { useSyncExternalStore } from 'react';

let lista; // undefined = cargando, null = sin sesión
const subs = new Set();
export function setMisPedidos(l) { lista = l; subs.forEach((f) => f()); }
const sub = (f) => { subs.add(f); return () => subs.delete(f); };
export const useMisPedidos = () => useSyncExternalStore(sub, () => lista);
