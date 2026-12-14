import { NavLink, Link } from 'react-router';
import { Home, Package, UserRound, Plus, ShieldCheck } from 'lucide-react';
import { Logo, cx } from './ui.jsx';
import { useSession } from '../lib/session.jsx';
import { useMisPedidos } from '../lib/store.js';

const LINKS = [
  { to: '/', t: 'Inicio', I: Home, end: true },
  { to: '/pedidos', t: 'Mis pedidos', I: Package },
  { to: '/perfil', t: 'Perfil', I: UserRound }
];

/**
 * Estructura de las pantallas del cliente: barra superior (con enlaces en tabletas y computadoras)
 * y barra inferior fija en teléfonos. Sin menús laterales.
 */
export default function ClienteShell({ children, titulo, sub, atras, derecha, sinBarra, ancho = 'max-w-3xl', fondo }) {
  const s = useSession();
  const lista = useMisPedidos();
  const noLeidos = (lista || []).reduce((t, p) => t + (p.noLeidoCliente || 0), 0);
  return (
    <div className={cx('min-h-full', fondo || 'bg-app')}>
      <header className="sticky top-0 z-40 glass border-b border-line safe-top">
        <div className={cx('mx-auto flex h-16 items-center gap-3 px-4', ancho === 'full' ? 'max-w-6xl' : 'max-w-5xl')}>
          {atras ? (
            <>
              {atras}
              <div className="min-w-0 flex-1">
                <h1 className="truncate font-display text-[17px] font-bold leading-tight">{titulo}</h1>
                {sub && <p className="truncate text-xs text-ink-3">{sub}</p>}
              </div>
            </>
          ) : (
            <Link to="/" className="mr-auto shrink-0"><Logo size={38} /></Link>
          )}
          <nav className="hidden items-center gap-1 md:flex">
            {LINKS.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.end}
                className={({ isActive }) => cx('relative flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition', isActive ? 'bg-gold-500/12 text-gold-600' : 'text-ink-2 hover:surface-2')}>
                <l.I className="size-4" />{l.t}
                {l.to === '/pedidos' && noLeidos > 0 && <span className="grid min-w-5 place-items-center rounded-full bg-bad px-1 text-[11px] font-bold text-white">{noLeidos}</span>}
              </NavLink>
            ))}
            {s.isStaff && <Link to="/admin" className="ml-1 flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold text-sky hover:surface-2"><ShieldCheck className="size-4" />Panel</Link>}
            <Link to="/pedir" className="ml-2 inline-flex h-10 items-center gap-1.5 rounded-xl gold-grad px-4 text-sm font-bold text-white shadow-md"><Plus className="size-4" />Pedir</Link>
          </nav>
          {derecha}
        </div>
      </header>

      <main className={cx('mx-auto w-full', ancho === 'full' ? '' : ancho, !sinBarra && 'pb-28 md:pb-12')}>{children}</main>

      {!sinBarra && (
        <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line glass md:hidden" style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 6px)' }}>
          <div className="mx-auto grid max-w-md grid-cols-4 items-end px-2 pt-1.5">
            {LINKS.slice(0, 2).map((l) => <Tab key={l.to} l={l} badge={l.to === '/pedidos' ? noLeidos : 0} />)}
            <Link to="/pedir" className="flex flex-col items-center gap-1 pb-0.5" aria-label="Pedir">
              <span className="-mt-6 grid size-14 place-items-center rounded-2xl gold-grad text-white shadow-[0_10px_24px_-8px_#ff6a00] ring-4 ring-[var(--bg)]"><Plus className="size-7" /></span>
              <span className="text-[11px] font-bold text-gold-600">Pedir</span>
            </Link>
            <Tab l={LINKS[2]} />
          </div>
        </nav>
      )}
    </div>
  );
}

function Tab({ l, badge }) {
  return (
    <NavLink to={l.to} end={l.end} className={({ isActive }) => cx('relative flex flex-col items-center gap-1 py-1 text-[11px] font-semibold', isActive ? 'text-gold-600' : 'text-ink-3')}>
      <span className="relative"><l.I className="size-6" />
        {badge > 0 && <span className="absolute -right-2.5 -top-1.5 grid min-w-[18px] place-items-center rounded-full bg-bad px-1 text-[10px] font-bold text-white ring-2 ring-[var(--surface)]">{badge}</span>}
      </span>
      {l.t}
    </NavLink>
  );
}
