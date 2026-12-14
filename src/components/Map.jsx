import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { AMZ_MAX_BOUNDS, PUERTO_AYACUCHO } from '../lib/geo.js';

// Mapas vectoriales 100 % gratuitos y sin clave: OpenFreeMap (datos de OpenStreetMap).
const STYLES = {
  light: 'https://tiles.openfreemap.org/styles/liberty',
  dark: 'https://tiles.openfreemap.org/styles/dark'
};

const pinHTML = (color, label) => `
  <div style="position:relative;width:34px;height:44px">
    <svg width="34" height="44" viewBox="0 0 34 44" style="filter:drop-shadow(0 4px 6px rgba(0,0,0,.35))"><path d="M17 43c0 0 15-15.6 15-26A15 15 0 0 0 2 17c0 10.4 15 26 15 26z" fill="${color}" stroke="#fff" stroke-width="2.5"/>
    <circle cx="17" cy="17" r="5.5" fill="#fff"/></svg>
    ${label ? `<div style="position:absolute;left:50%;bottom:48px;transform:translateX(-50%);white-space:nowrap;max-width:220px;overflow:hidden;text-overflow:ellipsis;background:#071430;color:#fff;font:600 12px 'Inter Variable',sans-serif;padding:5px 9px;border-radius:10px;box-shadow:0 6px 16px rgba(0,0,0,.3)">${label}</div>` : ''}
  </div>`;

const meHTML = `<div style="position:relative;width:22px;height:22px">
  <span style="position:absolute;inset:0;border-radius:50%;background:#1e90ff;opacity:.35" class="animate-pulse-ring"></span>
  <span style="position:absolute;inset:3px;border-radius:50%;background:#1e90ff;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35)"></span></div>`;

function el(html, cls = '') {
  const d = document.createElement('div');
  d.className = `vt-marker ${cls}`;
  d.innerHTML = html;
  return d;
}
const toLngLat = (p) => (Array.isArray(p) ? [p[1], p[0]] : [p.lng, p.lat]);

const MapView = forwardRef(function MapView(
  { center, zoom = 14, pickup, dropoff, line, me, onMoveEnd, onMoveStart, dark, className, interactive = true, fit, fitPadding, markers, lines, sinLimite },
  ref
) {
  const box = useRef(null);
  const map = useRef(null);
  const st = useRef({ ready: false, line: null, mk: new Map(), lines: [] });
  const cbs = useRef({});
  cbs.current = { onMoveEnd, onMoveStart };

  const pad = (p = {}) => ({ top: p.top ?? 90, bottom: p.bottom ?? 320, left: p.left ?? 50, right: p.right ?? 50 });
  const safePad = (p) => {
    const c = map.current?.getContainer();
    if (!c) return p;
    const h = c.clientHeight, w = c.clientWidth;
    // Evita rellenos imposibles en pantallas pequeñas.
    // Se recorta primero el margen superior: el panel inferior tapa el mapa de verdad.
    let { top, bottom } = p;
    const libre = h - 120;
    if (top + bottom > libre) { top = Math.max(40, libre - bottom); if (top + bottom > libre) bottom = Math.max(60, libre - top); }
    const kx = Math.min(1, (w - 60) / Math.max(1, p.left + p.right));
    return { top, bottom, left: p.left * kx, right: p.right * kx };
  };

  // Líneas extra (monitor del panel): [{ id, coords: [{lat,lng}...], color, dashed }]
  const drawLines = () => {
    const m = map.current;
    if (!m || !st.current.ready) return;
    const feats = (st.current.lines || []).filter((l) => l.coords?.length > 1).map((l) => ({
      type: 'Feature', properties: { color: l.color || '#ff8a00', dashed: l.dashed ? 1 : 0 },
      geometry: { type: 'LineString', coordinates: l.coords.map(toLngLat) }
    }));
    const data = { type: 'FeatureCollection', features: feats };
    const src = m.getSource('extras');
    if (src) src.setData(data);
    else {
      m.addSource('extras', { type: 'geojson', data });
      m.addLayer({ id: 'extras-solid', type: 'line', source: 'extras', filter: ['==', ['get', 'dashed'], 0], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ['get', 'color'], 'line-width': 4, 'line-opacity': 0.85 } });
      m.addLayer({ id: 'extras-dash', type: 'line', source: 'extras', filter: ['==', ['get', 'dashed'], 1], layout: { 'line-cap': 'round' }, paint: { 'line-color': ['get', 'color'], 'line-width': 3, 'line-dasharray': [1.5, 1.5], 'line-opacity': 0.9 } });
    }
  };

  const drawLine = () => {
    const m = map.current;
    if (!m || !st.current.ready) return;
    const data = { type: 'Feature', geometry: { type: 'LineString', coordinates: (st.current.line || []).map(toLngLat) } };
    const src = m.getSource('ruta');
    if (src) src.setData(data);
    else {
      m.addSource('ruta', { type: 'geojson', data });
      m.addLayer({ id: 'ruta-borde', type: 'line', source: 'ruta', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#071430', 'line-width': 9, 'line-opacity': 0.3 } });
      m.addLayer({ id: 'ruta', type: 'line', source: 'ruta', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#ff8a00', 'line-width': 5 } });
    }
  };

  useEffect(() => {
    const m = new maplibregl.Map({
      container: box.current,
      style: dark ? STYLES.dark : STYLES.light,
      center: [center?.lng ?? PUERTO_AYACUCHO.lng, center?.lat ?? PUERTO_AYACUCHO.lat],
      ...(sinLimite ? { minZoom: 3 } : { maxBounds: AMZ_MAX_BOUNDS, minZoom: 5 }),
      zoom,
      attributionControl: { compact: true, customAttribution: '© OpenStreetMap' },
      interactive,
      dragRotate: false,
      pitchWithRotate: false,
      fadeDuration: 150
    });
    m.touchZoomRotate.disableRotation();
    m.on('movestart', (e) => { if (e.originalEvent) cbs.current.onMoveStart?.(e); });
    m.on('moveend', () => { const c = m.getCenter(); cbs.current.onMoveEnd?.({ lat: c.lat, lng: c.lng }); });
    m.on('style.load', () => { st.current.ready = true; drawLine(); drawLines(); });
    map.current = m;
    const ro = new ResizeObserver(() => m.resize());
    ro.observe(box.current);
    return () => { ro.disconnect(); m.remove(); map.current = null; st.current = { ready: false, line: null, mk: new Map(), lines: [] }; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const m = map.current;
    if (!m) return;
    const url = dark ? STYLES.dark : STYLES.light;
    if (m._vtStyle && m._vtStyle !== url) { st.current.ready = false; m.setStyle(url); }
    m._vtStyle = url;
  }, [dark]);

  useImperativeHandle(ref, () => ({
    flyTo: (p, z) => map.current?.flyTo({ center: toLngLat(p), zoom: z ?? map.current.getZoom(), duration: 900, essential: true }),
    fitTo: (pts, p) => fitPts(pts, p),
    center: () => map.current?.getCenter(),
    invalidate: () => map.current?.resize()
  }), []); // eslint-disable-line react-hooks/exhaustive-deps

  function fitPts(pts, p) {
    const m = map.current;
    if (!m || !pts?.length) return;
    const ll = pts.map(toLngLat);
    const b = ll.reduce((bb, c) => bb.extend(c), new maplibregl.LngLatBounds(ll[0], ll[0]));
    const same = b.getNorthEast().distanceTo(b.getSouthWest()) < 30;
    if (same) m.easeTo({ center: b.getCenter(), zoom: Math.max(m.getZoom(), 15.5), padding: safePad(pad(p)), duration: 800 });
    else m.fitBounds(b, { padding: safePad(pad(p)), duration: 900, maxZoom: 16.5 });
  }

  // Origen / destino
  useEffect(() => {
    const m = map.current; if (!m) return;
    for (const [k, p, color] of [['pickup', pickup, '#ff8a00'], ['dropoff', dropoff, '#183170']]) {
      st.current[k]?.remove(); st.current[k] = null;
      if (p) st.current[k] = new maplibregl.Marker({ element: el(pinHTML(color, p.label)), anchor: 'bottom' }).setLngLat(toLngLat(p)).addTo(m);
    }
  }, [pickup?.lat, pickup?.lng, pickup?.label, dropoff?.lat, dropoff?.lng, dropoff?.label]); // eslint-disable-line react-hooks/exhaustive-deps

  // Ruta
  useEffect(() => { st.current.line = line?.length > 1 ? line : null; drawLine(); }, [line]); // eslint-disable-line react-hooks/exhaustive-deps

  // Marcadores extra (monitor): [{ id, lat, lng, html, onClick, z }]. Se actualizan por id sin parpadeo.
  const mkKey = (markers || []).map((k) => `${k.id}:${k.lat?.toFixed(5)},${k.lng?.toFixed(5)}:${k.html?.length}:${k.key || ''}`).join('|');
  useEffect(() => {
    const m = map.current; if (!m) return;
    const vivos = new Set();
    for (const k of markers || []) {
      if (!(Number.isFinite(k.lat) && Number.isFinite(k.lng))) continue;
      vivos.add(k.id);
      const prev = st.current.mk.get(k.id);
      if (prev && prev.html === k.html) { prev.marker.setLngLat([k.lng, k.lat]); prev.onClick = k.onClick; continue; }
      prev?.marker.remove();
      const e = el(k.html, 'vt-extra');
      if (k.z) e.style.zIndex = String(k.z);
      const rec = { html: k.html, onClick: k.onClick, marker: null };
      e.addEventListener('click', (ev) => { ev.stopPropagation(); rec.onClick?.(); });
      rec.marker = new maplibregl.Marker({ element: e, anchor: k.anchor || 'center' }).setLngLat([k.lng, k.lat]).addTo(m);
      st.current.mk.set(k.id, rec);
    }
    for (const [id, rec] of st.current.mk) if (!vivos.has(id)) { rec.marker.remove(); st.current.mk.delete(id); }
  }, [mkKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const lnKey = JSON.stringify((lines || []).map((l) => [l.id, l.color, l.dashed, (l.coords || []).map((c) => [c.lat?.toFixed(5), c.lng?.toFixed(5)])]));
  useEffect(() => { st.current.lines = lines || []; drawLines(); }, [lnKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // Ubicación propia
  useEffect(() => {
    const m = map.current; if (!m) return;
    if (!me) { st.current.me?.remove(); st.current.me = null; return; }
    if (st.current.me) st.current.me.setLngLat(toLngLat(me));
    else st.current.me = new maplibregl.Marker({ element: el(meHTML) }).setLngLat(toLngLat(me)).addTo(m);
  }, [me?.lat, me?.lng]); // eslint-disable-line react-hooks/exhaustive-deps

  // Encuadre automático
  const fitKey = fit?.map((p) => (Array.isArray(p) ? `${p[0].toFixed(4)},${p[1].toFixed(4)}` : `${p.lat?.toFixed(4)},${p.lng?.toFixed(4)}`)).join('|');
  const padKey = fitPadding ? `${fitPadding.top}|${Math.round((fitPadding.bottom || 0) / 40)}` : '';
  useEffect(() => { if (fit?.length) fitPts(fit, fitPadding); }, [fitKey, padKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // MapLibre fuerza position:relative en su contenedor: se envuelve para conservar el posicionamiento.
  return <div className={className || 'absolute inset-0'}><div ref={box} style={{ width: '100%', height: '100%' }} /></div>;
});

export default MapView;
