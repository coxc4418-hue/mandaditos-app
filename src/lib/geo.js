// Geografía 100 % gratuita y limitada al estado Amazonas (Venezuela).
// 1) Catálogo local de sectores, comunidades y lugares reales (OpenStreetMap) -> instantáneo y sin internet.
// 2) Photon y Nominatim, filtrados por el contorno oficial del estado (el Orinoco separa Puerto Ayacucho de Colombia).
import AMAZONAS from '../data/amazonas.json';
import LUGARES from '../data/lugares.json';

/** Sede de Mandaditos: Av. Perimetral, frente a la U.E.N. Félix Solano, El Escondido I, Puerto Ayacucho. */
export const SEDE = { lat: 5.66598, lng: -67.58838, titulo: 'Mandaditos (sede principal)', detalle: 'Av. Perimetral, frente a la U.E.N. Félix Solano, El Escondido I' };
export const PUERTO_AYACUCHO = { lat: 5.6639, lng: -67.6236 };
/** Rectángulo que contiene al estado (oeste, sur, este, norte). */
export const AMZ_BBOX = [-67.87, 0.64, -63.35, 6.2];
/** Límites del mapa: el estado con un pequeño margen. */
export const AMZ_MAX_BOUNDS = [[-68.6, 0.2], [-62.8, 6.7]];

const R = 6371;
const rad = (d) => (d * Math.PI) / 180;

export function haversineKm(a, b) {
  if (!a || !b) return 0;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function enAnillo(lng, lat, ring) {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [x1, y1] = ring[i];
    const [x2, y2] = ring[j];
    if ((y1 > lat) !== (y2 > lat) && lng < ((x2 - x1) * (lat - y1)) / (y2 - y1) + x1) c = !c;
  }
  return c;
}

/** ¿El punto está dentro del estado Amazonas? (contorno oficial de OpenStreetMap) */
export function enAmazonas(p) {
  if (!p || !Number.isFinite(p.lat) || !Number.isFinite(p.lng)) return false;
  if (p.lng < AMZ_BBOX[0] || p.lng > AMZ_BBOX[2] || p.lat < AMZ_BBOX[1] || p.lat > AMZ_BBOX[3]) return false;
  return AMAZONAS.some((ring) => enAnillo(p.lng, p.lat, ring));
}

// ---------- Búsqueda local ----------
export const normalizar = (s = '') => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/\b(urb|urbanizacion|barrio|sector|bo|av|avenida|calle|comunidad|u\.?e\.?n?|unidad educativa)\b\.?/g, ' ')
  .replace(/[^a-z0-9ñ ]/g, ' ').replace(/\s+/g, ' ').trim();

const INDICE = LUGARES.map((l, i) => ({ ...l, id: `l${i}`, _n: normalizar(l.n), _c: normalizar(`${l.k} ${l.c}`) }));

/** Busca en el catálogo local. Tolera tildes, mayúsculas y prefijos como "Urb", "Barrio", "Sector". */
export function buscarLocal(q, near, max = 8) {
  const nq = normalizar(q);
  if (nq.length < 2) return [];
  const toks = nq.split(' ');
  const out = [];
  for (const l of INDICE) {
    let score = 0;
    if (l._n === nq) score = 100;
    else if (l._n.startsWith(nq)) score = 70;
    else if (toks.every((t) => l._n.includes(t))) score = 50;
    else if (toks.every((t) => l._n.includes(t) || l._c.includes(t))) score = 25;
    if (!score) continue;
    score += l.p * 2;
    if (near) score -= Math.min(haversineKm(near, l), 300) / 15;
    out.push({ ...l, score });
  }
  return out.sort((a, b) => b.score - a.score).slice(0, max).map((l) => ({
    id: l.id, lat: l.lat, lng: l.lng, titulo: l.n, detalle: `${l.k} · ${l.c}`, dir: `${l.n}, ${l.c}`, fuente: 'local', tipo: l.k
  }));
}

/** Sector más cercano del catálogo (para mostrar "Sector X, Puerto Ayacucho"). */
export function sectorCercano(p) {
  let best = null;
  for (const l of INDICE) {
    if (!['Sector', 'Urbanización', 'Ciudad', 'Pueblo', 'Comunidad', 'Caserío'].includes(l.k)) continue;
    const d = haversineKm(p, l);
    if (!best || d < best.d) best = { n: l.n, c: l.c, d };
  }
  if (!best) return 'Amazonas';
  if (best.d < 1.3) return best.c && best.c !== 'Amazonas' && !best.c.startsWith('cerca') ? `${best.n}, ${best.c.split(', ').pop()}` : best.n;
  return best.d < 8 ? `cerca de ${best.n}` : 'Amazonas';
}

// ---------- Servicios en línea ----------
const cache = new Map();
async function getJSON(url, ms = 7000) {
  if (cache.has(url)) return cache.get(url);
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(url, { signal: ctl.signal, headers: { Accept: 'application/json' } });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const j = await r.json();
    cache.set(url, j);
    if (cache.size > 300) cache.delete(cache.keys().next().value);
    return j;
  } finally {
    clearTimeout(t);
  }
}

function photonItem(f) {
  const pr = f.properties || {};
  const [lng, lat] = f.geometry.coordinates;
  const calle = [pr.street, pr.housenumber].filter(Boolean).join(' ');
  const titulo = pr.name || calle || pr.district || pr.city || 'Ubicación';
  const zona = [pr.name && calle ? calle : null, pr.district || pr.locality, pr.city || pr.county]
    .filter((x, i, arr) => x && x !== titulo && arr.indexOf(x) === i);
  zona.push('Amazonas');
  const detalle = zona.join(', ');
  return { id: `p${pr.osm_type}${pr.osm_id}`, lat, lng, titulo, detalle, dir: `${titulo}, ${detalle}`, fuente: 'osm' };
}

const esAmazonasVE = (cc, state) => (cc || 'VE').toUpperCase() === 'VE' && (!state || /amazonas/i.test(state));

/** Autocompletado de direcciones SOLO dentro del estado Amazonas. */
export async function searchPlaces(q, near) {
  q = q.trim();
  if (q.length < 2) return [];
  const local = buscarLocal(q, near, 7);
  if (q.length < 3) return local;
  let online = [];
  const ref = near && enAmazonas(near) ? near : PUERTO_AYACUCHO;
  try {
    const j = await getJSON(`https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=12&lang=default&bbox=${AMZ_BBOX.join(',')}&lat=${ref.lat.toFixed(4)}&lon=${ref.lng.toFixed(4)}&location_bias_scale=0.5`);
    online = (j.features || [])
      .filter((f) => esAmazonasVE(f.properties?.countrycode, f.properties?.state))
      .map(photonItem)
      .filter(enAmazonas);
  } catch { /* probamos Nominatim */ }
  if (online.length < 2) {
    try {
      const vb = `${AMZ_BBOX[0]},${AMZ_BBOX[3]},${AMZ_BBOX[2]},${AMZ_BBOX[1]}`;
      const j = await getJSON(`https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&countrycodes=ve&accept-language=es&limit=10&viewbox=${vb}&bounded=1&q=${encodeURIComponent(q)}`);
      online = online.concat(j.filter((r) => esAmazonasVE(r.address?.country_code, r.address?.state)).map((r) => {
        const a = r.address || {};
        const titulo = r.name || r.display_name.split(',')[0];
        const detalle = [a.road, a.neighbourhood || a.suburb, a.city || a.town || a.village || a.county, 'Amazonas']
          .filter((x, i, arr) => x && x !== titulo && arr.indexOf(x) === i).join(', ');
        return { id: `n${r.place_id}`, lat: +r.lat, lng: +r.lon, titulo, detalle, dir: `${titulo}, ${detalle}`, fuente: 'osm' };
      }).filter(enAmazonas));
    } catch { /* sin red */ }
  }
  return ordenar(dedupe([...local, ...online]), ref).slice(0, 10);
}

function dedupe(list) {
  const seen = new Set();
  return list.filter((x) => {
    const k = `${normalizar(x.titulo)}|${x.lat.toFixed(3)}|${x.lng.toFixed(3)}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

function ordenar(list, near) {
  return list
    .map((x, i) => ({ ...x, distKm: near ? haversineKm(near, x) : null, _i: i + (x.fuente === 'local' ? 0 : 2) }))
    .sort((a, b) => (a._i + Math.min(a.distKm || 0, 400) / 40) - (b._i + Math.min(b.distKm || 0, 400) / 40))
    .map(({ _i, ...x }) => x);
}

/** Dirección legible de unas coordenadas (solo dentro de Amazonas). */
export async function reverseGeocode(p) {
  const key = `${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}`;
  const sector = sectorCercano(p);
  if (!enAmazonas(p)) return { lat: p.lat, lng: p.lng, titulo: 'Fuera del estado Amazonas', detalle: key, dir: key, fuera: true };
  try {
    const r = await getJSON(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&addressdetails=1&accept-language=es&lat=${p.lat}&lon=${p.lng}`);
    const a = r.address || {};
    const calle = [a.road || a.pedestrian || a.footway || a.track, a.house_number].filter(Boolean).join(' ');
    const titulo = r.name || calle || a.neighbourhood || a.suburb || sector;
    const detalle = [calle && calle !== titulo ? calle : null, a.neighbourhood || a.suburb, a.city || a.town || a.village || a.county, 'Amazonas']
      .filter((x, i, arr) => x && x !== titulo && arr.indexOf(x) === i).join(', ');
    return { lat: p.lat, lng: p.lng, titulo, detalle, dir: `${titulo}, ${detalle}`, sector };
  } catch {
    return { lat: p.lat, lng: p.lng, titulo: 'Punto en el mapa', detalle: sector, dir: `Punto en el mapa, ${sector}`, sector };
  }
}

/** Ruta por carretera con OSRM; si no responde, estima con línea recta × 1,35. */
export async function route(points) {
  const coords = points.map((p) => `${p.lng.toFixed(6)},${p.lat.toFixed(6)}`).join(';');
  try {
    const j = await getJSON(`https://router.project-osrm.org/route/v1/driving/${coords}?overview=full&geometries=geojson&alternatives=false&steps=false`, 9000);
    const r = j.routes?.[0];
    if (!r) throw new Error('sin ruta');
    return { distKm: r.distance / 1000, durMin: (r.duration / 60) * 1.2, line: r.geometry.coordinates.map(([lng, lat]) => [lat, lng]), exacta: true };
  } catch {
    let d = 0;
    for (let i = 1; i < points.length; i++) d += haversineKm(points[i - 1], points[i]);
    const distKm = d * 1.35;
    return { distKm, durMin: (distKm / 28) * 60, line: points.map((p) => [p.lat, p.lng]), exacta: false };
  }
}

/** Ubicación actual del dispositivo. */
export function currentPosition(opts = {}) {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error('Este dispositivo no tiene GPS disponible'));
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy }),
      (e) => reject(new Error(e.code === 1 ? 'Permiso de ubicación denegado. Actívalo para ubicarte en el mapa.' : 'No pudimos obtener tu ubicación')),
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 15000, ...opts }
    );
  });
}

export const mapsLink = (p) => `https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}`;
export const rutaLink = (a, b) => `https://www.google.com/maps/dir/?api=1&origin=${a.lat},${a.lng}&destination=${b.lat},${b.lng}&travelmode=driving`;
