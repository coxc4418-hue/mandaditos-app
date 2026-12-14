import { Component, createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import clsx from 'clsx';
import { Loader2, Star, X, CheckCircle2, AlertTriangle, Info } from 'lucide-react';
import { iniciales } from '../lib/format.js';

export const cx = clsx;

/** Logo de Mandaditos. `full`: logo completo con brillo; si no, marca + nombre. */
export function Logo({ size = 36, withText = true, full, className = '' }) {
  if (full) {
    return <img src="/logo.webp" alt="Mandaditos" width="900" height="604" className={cx('h-auto select-none', className)} style={{ width: size }} draggable={false} />;
  }
  return (
    <div className={cx('flex items-center gap-2.5 select-none', className)}>
      <span className="relative block shrink-0 overflow-hidden navy-grad shadow-[0_6px_18px_-8px_#ff8a00aa] ring-1 ring-white/10" style={{ width: size, height: size, borderRadius: size * 0.28 }}>
        <img src="/logo-sm.webp" alt="" draggable={false} className="absolute max-w-none"
          style={{ width: size * 2.1, left: -size * 2.1 * 0.285, top: -size * 2.1 * 0.6705 * 0.11 + size * 0.14 }} />
      </span>
      {withText && (
        <span className="font-display font-extrabold tracking-tight leading-none" style={{ fontSize: size * 0.56 }}>
          Manda<span className="brand-text">ditos</span>
        </span>
      )}
    </div>
  );
}

const variants = {
  gold: 'gold-grad text-white shadow-[0_10px_26px_-10px_#ff6a00cc] hover:brightness-105 [text-shadow:0_1px_1px_rgba(120,40,0,.35)]',
  dark: 'bg-night-900 text-white dark:bg-white dark:text-night-950 hover:opacity-90',
  soft: 'surface-2 text-ink hover:brightness-95 dark:hover:brightness-125',
  outline: 'border border-line text-ink hover:surface-2',
  ghost: 'text-ink-2 hover:surface-2',
  danger: 'bg-bad text-white hover:brightness-110',
  ok: 'bg-ok text-white hover:brightness-110'
};

export function Button({ variant = 'gold', size = 'md', loading, icon: Icon, children, className, disabled, block, ...p }) {
  const sizes = { sm: 'h-9 px-3.5 text-sm rounded-xl gap-1.5', md: 'h-12 px-5 rounded-2xl gap-2', lg: 'h-14 px-6 text-[17px] rounded-2xl gap-2.5' };
  return (
    <button
      className={cx('inline-flex items-center justify-center font-semibold transition active:scale-[.97] disabled:opacity-50 disabled:pointer-events-none select-none',
        variants[variant], sizes[size], block && 'w-full', className)}
      disabled={disabled || loading}
      {...p}
    >
      {loading ? <Loader2 className="size-5 animate-spin" /> : Icon && <Icon className={size === 'sm' ? 'size-4' : 'size-5'} />}
      {children}
    </button>
  );
}

export function IconButton({ icon: Icon, className, label, ...p }) {
  return (
    <button aria-label={label} title={label}
      className={cx('grid place-items-center size-11 rounded-2xl surface shadow-[0_6px_20px_-8px_rgba(0,0,0,.35)] border border-line active:scale-95 transition', className)} {...p}>
      <Icon className="size-5" />
    </button>
  );
}

export function Field({ label, hint, error, icon: Icon, className, right, ...p }) {
  return (
    <label className={cx('block', className)}>
      {label && <span className="mb-1.5 block text-[13px] font-medium text-ink-2">{label}</span>}
      <span className="relative block">
        {Icon && <Icon className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-ink-3" />}
        {p.as === 'select' ? (
          <select {...p} as={undefined} className={cx('field appearance-none', Icon && 'pl-10')}>{p.children}</select>
        ) : p.as === 'textarea' ? (
          <textarea {...p} as={undefined} className={cx('field min-h-24 resize-none', Icon && 'pl-10')} />
        ) : (
          <input {...p} className={cx('field', Icon && 'pl-10', right && 'pr-12')} />
        )}
        {right && <span className="absolute right-2 top-1/2 -translate-y-1/2">{right}</span>}
      </span>
      {error ? <span className="mt-1 block text-xs text-bad">{error}</span> : hint && <span className="mt-1 block text-xs text-ink-3">{hint}</span>}
    </label>
  );
}

export function Spinner({ className }) {
  return <Loader2 className={cx('animate-spin text-gold-500', className || 'size-6')} />;
}

export function FullLoader({ text = 'Cargando…' }) {
  // Con internet lento (Amazonas) la carga puede tardar: a los 12 s se ofrece reintentar en vez de girar para siempre.
  const [lento, setLento] = useState(false);
  useEffect(() => { const t = setTimeout(() => setLento(true), 12000); return () => clearTimeout(t); }, []);
  return (
    <div className="grid h-full min-h-[60vh] place-items-center bg-app">
      <div className="flex flex-col items-center gap-4 px-6 text-center">
        <Logo size={64} withText={false} />
        <div className="h-1 w-28 overflow-hidden rounded-full surface-2"><div className="h-full w-1/2 gold-grad rounded-full animate-[loadbar_1.1s_ease-in-out_infinite]" /></div>
        <p className="text-sm text-ink-3">{text}</p>
        {lento && (
          <div className="max-w-xs" data-carga-lenta>
            <p className="text-sm text-ink-2">Tu conexión está lenta. Seguimos intentando…</p>
            <button type="button" onClick={() => location.reload()} className="mt-3 rounded-2xl gold-grad px-5 py-2.5 text-sm font-bold text-white">Reintentar</button>
          </div>
        )}
      </div>
    </div>
  );
}

/** Si falla la descarga de una parte de la app (mala señal) o algo se rompe, nunca deja la pantalla en blanco. */
export class ErrorPantalla extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error) {
    const red = /Importing a module script failed|Failed to fetch dynamically imported module|error loading dynamically imported module|Loading chunk|preload CSS/i.test(String(error?.message));
    let ultimo = 0; try { ultimo = Number(sessionStorage.getItem('md-recarga') || 0); } catch { /* sin storage */ }
    // Una parte de la app no se pudo bajar: se recarga sola una vez (máximo cada 30 s).
    if (red && Date.now() - ultimo > 30000) { try { sessionStorage.setItem('md-recarga', String(Date.now())); } catch { /* sin storage */ } location.reload(); }
  }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="grid min-h-full place-items-center bg-app p-6 text-center" data-error-pantalla>
        <div className="max-w-sm">
          <Logo size={64} withText={false} className="mx-auto w-fit" />
          <h1 className="mt-5 font-display text-xl font-extrabold">No se pudo cargar esta pantalla</h1>
          <p className="mt-2 text-sm text-ink-2">Puede ser la señal de internet. Revisa tu conexión y toca reintentar.</p>
          <button type="button" onClick={() => location.reload()} className="mt-5 rounded-2xl gold-grad px-6 py-3 font-bold text-white">Reintentar</button>
        </div>
      </div>
    );
  }
}

export function Badge({ tone = 'neutral', children, className }) {
  const t = {
    neutral: 'surface-2 text-ink-2',
    gold: 'bg-gold-500/15 text-gold-700 dark:text-gold-400',
    navy: 'bg-night-700/10 text-night-700 dark:bg-white/10 dark:text-white',
    ok: 'bg-ok/15 text-emerald-700 dark:text-emerald-400',
    bad: 'bg-bad/15 text-red-700 dark:text-red-400',
    sky: 'bg-sky/15 text-blue-700 dark:text-blue-400'
  };
  return <span className={cx('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold', t[tone], className)}>{children}</span>;
}

export function Stars({ value = 0, size = 14, onChange, className }) {
  return (
    <span className={cx('inline-flex items-center gap-0.5', className)}>
      {[1, 2, 3, 4, 5].map((i) => (
        <button key={i} type="button" disabled={!onChange} onClick={() => onChange?.(i)} aria-label={`${i} estrellas`}
          className={cx(onChange && 'p-1 active:scale-90 transition')}>
          <Star style={{ width: size, height: size }} className={i <= Math.round(value) ? 'fill-gold-500 text-gold-500' : 'text-ink-3/50'} />
        </button>
      ))}
    </span>
  );
}

export function Avatar({ name, src, size = 44, className }) {
  return src ? (
    <img src={src} alt="" className={cx('rounded-full object-cover', className)} style={{ width: size, height: size }} />
  ) : (
    <div className={cx('grid shrink-0 place-items-center rounded-full gold-grad font-bold text-white', className)} style={{ width: size, height: size, fontSize: size * 0.36 }}>
      {iniciales(name)}
    </div>
  );
}

export function Empty({ icon: Icon = Info, title, text, action }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center animate-float-up">
      <div className="mb-4 grid size-16 place-items-center rounded-3xl surface-2"><Icon className="size-7 text-ink-3" /></div>
      <p className="font-display text-lg font-semibold">{title}</p>
      {text && <p className="mt-1 max-w-xs text-sm text-ink-3">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/** Hoja inferior estilo app nativa. */
export function Sheet({ open, onClose, children, title, className, wide }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[1200] flex items-end justify-center sm:items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-black/45 backdrop-blur-[2px]" onClick={onClose} />
          <motion.div
            className={cx('relative max-h-[92vh] w-full overflow-y-auto rounded-t-[28px] surface safe-bottom sm:rounded-[28px]', wide ? 'sm:max-w-3xl' : 'sm:max-w-md', className)}
            initial={{ y: 60, opacity: 0.6 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 80, opacity: 0 }}
            transition={{ type: 'spring', damping: 30, stiffness: 340 }}
          >
            <div className="sticky top-0 z-10 surface px-5 pt-3 pb-2">
              <div className="mx-auto mb-2 h-1.5 w-10 rounded-full surface-2 sm:hidden" />
              {title && (
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-display text-lg font-semibold">{title}</h3>
                  <button onClick={onClose} className="grid size-9 place-items-center rounded-full surface-2" aria-label="Cerrar"><X className="size-4" /></button>
                </div>
              )}
            </div>
            <div className="px-5 pb-6">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Segmented({ options, value, onChange, className }) {
  return (
    <div className={cx('no-scrollbar flex max-w-full overflow-x-auto rounded-2xl surface-2 p-1', className)}>
      {options.map((o) => (
        <button key={o.value} type="button" onClick={() => onChange(o.value)}
          className={cx('relative flex-1 shrink-0 whitespace-nowrap rounded-xl px-3 py-2 text-sm font-semibold transition', value === o.value ? 'text-ink' : 'text-ink-3')}>
          {value === o.value && <motion.span layoutId={`seg-${options.map((x) => x.value).join()}`} className="absolute inset-0 rounded-xl surface shadow-sm" transition={{ type: 'spring', damping: 30, stiffness: 400 }} />}
          <span className="relative">{o.label}</span>
        </button>
      ))}
    </div>
  );
}

export function Toggle({ checked, onChange, label, desc }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 py-2">
      <span>
        <span className="block font-medium">{label}</span>
        {desc && <span className="block text-xs text-ink-3">{desc}</span>}
      </span>
      <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)}
        className={cx('relative h-7 w-12 shrink-0 rounded-full transition', checked ? 'bg-gold-500' : 'surface-2 border border-line')}>
        <span className={cx('absolute top-0.5 size-6 rounded-full bg-white shadow transition-all', checked ? 'left-[22px]' : 'left-0.5')} />
      </button>
    </label>
  );
}

// ---------- Avisos ----------
const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const push = useCallback((text, tone = 'ok') => {
    const id = Math.random();
    setItems((x) => [...x.slice(-2), { id, text, tone }]);
    setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), 3800);
  }, []);
  const icons = { ok: CheckCircle2, bad: AlertTriangle, info: Info };
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-[2000] flex flex-col items-center gap-2 p-3 safe-top">
        <AnimatePresence>
          {items.map((t) => {
            const I = icons[t.tone] || Info;
            return (
              <motion.div key={t.id} layout initial={{ y: -30, opacity: 0, scale: .95 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: -20, opacity: 0 }}
                className="pointer-events-auto flex max-w-md items-center gap-2.5 rounded-2xl bg-night-900 px-4 py-3 text-sm text-white shadow-2xl dark:bg-white dark:text-night-950">
                <I className={cx('size-5 shrink-0', t.tone === 'bad' ? 'text-bad' : t.tone === 'ok' ? 'text-ok' : 'text-gold-500')} />
                <span>{t.text}</span>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastCtx.Provider>
  );
}

/** Muestra un error de una promesa como aviso. */
export function useAction() {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const run = useCallback(async (fn, okMsg) => {
    setBusy(true);
    try {
      const r = await fn();
      if (okMsg) toast(okMsg, 'ok');
      return r;
    } catch (e) {
      toast(e.message || 'Ocurrió un error', 'bad');
      return undefined;
    } finally {
      setBusy(false);
    }
  }, [toast]);
  return [run, busy];
}

export function useInterval(fn, ms) {
  const ref = useRef(fn);
  useEffect(() => { ref.current = fn; });
  useEffect(() => {
    if (ms == null) return undefined;
    const t = setInterval(() => ref.current(), ms);
    return () => clearInterval(t);
  }, [ms]);
}

export function useNow(ms = 1000) {
  const [n, setN] = useState(Date.now());
  useInterval(() => setN(Date.now()), ms);
  return n;
}

export function PageHeader({ title, subtitle, back, right }) {
  return (
    <header className="sticky top-0 z-30 glass border-b border-line safe-top">
      <div className="mx-auto flex h-16 max-w-3xl items-center gap-3 px-4">
        {back}
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-display text-lg font-semibold leading-tight">{title}</h1>
          {subtitle && <p className="truncate text-xs text-ink-3">{subtitle}</p>}
        </div>
        {right}
      </div>
    </header>
  );
}

export function Confirm({ open, title, text, confirmText = 'Confirmar', tone = 'gold', onConfirm, onClose, children }) {
  const [busy, setBusy] = useState(false);
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      {text && <p className="text-sm text-ink-2">{text}</p>}
      {children}
      <div className="mt-5 grid grid-cols-2 gap-3">
        <Button variant="soft" onClick={onClose}>Volver</Button>
        <Button variant={tone} loading={busy} onClick={async () => { setBusy(true); try { await onConfirm(); } finally { setBusy(false); } }}>{confirmText}</Button>
      </div>
    </Sheet>
  );
}
