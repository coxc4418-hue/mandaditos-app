import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useSession } from '../lib/session.jsx';
import { watchMisPedidos } from '../lib/api.js';
import { sonidoMensaje, vibrar, notificar, contadorTitulo } from '../lib/avisos.js';
import { ESTADOS } from '../lib/servicios.js';
import { useToast } from './ui.jsx';
import { setMisPedidos, useMisPedidos } from '../lib/store.js';

/**
 * Escucha en segundo plano los pedidos del cliente: avisa con sonido, vibración y notificación
 * cuando la asistente responde o cambia el estado, aunque esté en otra pantalla de la app.
 */
export default function AvisosCliente() {
  const s = useSession();
  const loc = useLocation();
  const nav = useNavigate();
  const toast = useToast();
  const prev = useRef(null);
  const uid = s.profile && !s.loading ? s.user?.uid : null;

  useEffect(() => {
    if (!uid) { setMisPedidos(null); prev.current = null; return undefined; }
    return watchMisPedidos(uid, (lista) => {
      setMisPedidos(lista);
      const antes = prev.current;
      prev.current = new Map(lista.map((p) => [p.id, p]));
      if (!antes) return;
      for (const p of lista) {
        const a = antes.get(p.id);
        if (!a) continue;
        const enEste = location.pathname === `/pedido/${p.id}` && document.visibilityState === 'visible';
        if ((p.noLeidoCliente || 0) > (a.noLeidoCliente || 0) && p.ultimo?.de === 'equipo') {
          if (!enEste) {
            sonidoMensaje(); vibrar();
            toast(`💬 ${p.codigo}: ${p.ultimo.texto}`, 'info');
            notificar('Mandaditos te escribió', p.ultimo.texto, { tag: p.id, url: `/pedido/${p.id}`, forzar: !document.hasFocus() });
          }
        }
        if (p.estado !== a.estado && !enEste) {
          notificar(`Pedido ${p.codigo}: ${ESTADOS[p.estado]?.t}`, ESTADOS[p.estado]?.d || '', { tag: `${p.id}-e`, url: `/pedido/${p.id}` });
        }
      }
    });
  }, [uid]); // eslint-disable-line react-hooks/exhaustive-deps

  const lista = useMisPedidos();
  useEffect(() => {
    if (loc.pathname.startsWith('/admin')) return;
    const n = (lista || []).reduce((t, p) => t + (p.noLeidoCliente || 0), 0);
    contadorTitulo(n, 'Mandaditos');
  }, [lista, loc.pathname]);

  // Clic en una notificación del sistema (service worker) -> abre el pedido.
  useEffect(() => {
    const f = (e) => { if (e.data?.tipo === 'abrir' && e.data.url) nav(e.data.url); };
    navigator.serviceWorker?.addEventListener('message', f);
    return () => navigator.serviceWorker?.removeEventListener('message', f);
  }, [nav]);
  return null;
}
