// Monedas de pago: todo se cotiza en dólares y se convierte a la moneda que elige el cliente.
// Bolívares a tasa BCV y pesos colombianos a la tasa del día (ambas en Panel → Ajustes).
import { usd, bs } from './format.js';

export const MONEDAS = {
  usd: { v: 'usd', t: 'Dólares', corto: 'Dólares ($)', bandera: '🇺🇸' },
  cop: { v: 'cop', t: 'Pesos colombianos', corto: 'Pesos (COP)', bandera: '🇨🇴' },
  ves: { v: 'ves', t: 'Bolívares', corto: 'Bolívares (Bs)', bandera: '🇻🇪' }
};
export const LISTA_MONEDAS = [MONEDAS.usd, MONEDAS.cop, MONEDAS.ves];

const copF = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 });
export const cop = (n) => `${copF.format(Math.round(Number(n) || 0))} COP`;

/** Tasas a usar: las congeladas en la cotización (si existen) o las del día. */
export const tasas = (config, cot) => ({
  ves: Number(cot?.tasa) || Number(config?.tasaBCV) || 0,
  cop: Number(cot?.tasaCOP) || Number(config?.tasaCOP) || 0
});

/** Convierte un monto en dólares. Pesos: se redondea hacia arriba a 100 COP. Sin tasa → null. */
export function convertir(montoUsd, moneda, t = {}) {
  t = t || {};
  const m = Number(montoUsd) || 0;
  if (moneda === 'ves') return t.ves > 0 ? Math.round(m * t.ves * 100) / 100 : null;
  if (moneda === 'cop') return t.cop > 0 ? Math.ceil((m * t.cop) / 100) * 100 : null;
  return m;
}
export const fmt = (monto, moneda) => (moneda === 'ves' ? bs(monto) : moneda === 'cop' ? cop(monto) : usd(monto));

/** Precio en la moneda del cliente; si falta la tasa, cae a dólares. */
export function enMoneda(montoUsd, moneda = 'usd', t) {
  const v = convertir(montoUsd, moneda, t);
  return v == null ? usd(montoUsd) : fmt(v, moneda);
}

/** Equivalencias en las otras monedas (para mostrar en pequeño). */
export function equivalencias(montoUsd, moneda = 'usd', t) {
  return LISTA_MONEDAS.filter((x) => x.v !== moneda).map((x) => ({ v: x.v, txt: convertir(montoUsd, x.v, t) == null ? null : fmt(convertir(montoUsd, x.v, t), x.v) })).filter((x) => x.txt);
}
