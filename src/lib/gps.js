import { useEffect, useRef, useState } from 'react';
import { haversineKm } from './geo.js';

/** Radio (metros) dentro del cual el conductor puede finalizar el servicio. */
export const RADIO_FIN = 200;

/**
 * Sigue la ubicación del dispositivo en vivo.
 * onPos(pos) se llama como máximo cada `cadaMs` o cuando se mueve más de `cadaM` metros.
 * Devuelve { pos: {lat,lng,prec,t} | null, error: '' | 'denegado' | 'sin_gps' | 'fallo' }.
 */
export function useGPS({ onPos, cadaMs = 30000, cadaM = 50 } = {}) {
  const [pos, setPos] = useState(null);
  const [error, setError] = useState('');
  const ult = useRef(null);
  const cb = useRef(onPos);
  cb.current = onPos;

  useEffect(() => {
    if (!navigator.geolocation) { setError('sin_gps'); return undefined; }
    const id = navigator.geolocation.watchPosition(
      (g) => {
        const p = { lat: g.coords.latitude, lng: g.coords.longitude, prec: g.coords.accuracy || 0, t: Date.now() };
        setPos(p); setError('');
        const u = ult.current;
        if (!u || p.t - u.t >= cadaMs || haversineKm(u, p) * 1000 >= cadaM) { ult.current = p; cb.current?.(p); }
      },
      (e) => setError(e.code === 1 ? 'denegado' : 'fallo'),
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 20000 }
    );
    // Reenvía la última posición aunque no se mueva, para que el panel sepa que sigue conectado.
    const t = setInterval(() => { const u = ult.current; if (u && Date.now() - u.t >= cadaMs * 2) { const p = { ...u, t: Date.now() }; ult.current = p; cb.current?.(p); } }, cadaMs);
    return () => { navigator.geolocation.clearWatch(id); clearInterval(t); };
  }, [cadaMs, cadaM]);

  return { pos, error };
}

/** Metros desde la posición hasta el punto (o null si falta alguno). */
export const metrosA = (pos, punto) => (pos && punto ? Math.round(haversineKm(pos, punto) * 1000) : null);

/** ¿Está lo bastante cerca para finalizar? Se tolera algo del error del GPS (máx. 100 m extra). */
export const puedeFinalizar = (pos, punto) => {
  const d = metrosA(pos, punto);
  return d != null && d - Math.min(pos.prec || 0, 100) <= RADIO_FIN;
};

export const distTxt = (m) => (m == null ? '' : m < 1000 ? `${m} m` : `${(m / 1000).toFixed(1).replace('.', ',')} km`);
