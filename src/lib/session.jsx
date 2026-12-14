import { createContext, useContext, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, db, ADMIN_EMAIL } from './firebase.js';
import { watchConfig, mergeConfig, registroEnCurso } from './api.js';

const Ctx = createContext(null);
export const useSession = () => useContext(Ctx);

function readTheme() {
  try { return localStorage.getItem('md-theme') || 'system'; } catch { return 'system'; }
}

export function SessionProvider({ children }) {
  const [user, setUser] = useState(undefined);
  const [profile, setProfile] = useState(undefined);
  const [staffDoc, setStaffDoc] = useState(undefined);
  const [condDoc, setCondDoc] = useState(undefined);
  const registrando = useSyncExternalStore(registroEnCurso.sub, registroEnCurso.get);
  const [config, setConfig] = useState(() => mergeConfig({}));
  const [configReady, setConfigReady] = useState(false);
  const [theme, setThemeState] = useState(readTheme);
  const [sysDark, setSysDark] = useState(() => matchMedia('(prefers-color-scheme: dark)').matches);

  useEffect(() => {
    const mq = matchMedia('(prefers-color-scheme: dark)');
    const f = (e) => setSysDark(e.matches);
    mq.addEventListener('change', f);
    return () => mq.removeEventListener('change', f);
  }, []);
  const dark = theme === 'dark' || (theme === 'system' && sysDark);
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#050d24' : '#071430');
  }, [dark]);
  const setTheme = (t) => { setThemeState(t); try { localStorage.setItem('md-theme', t); } catch { /* sin almacenamiento */ } };

  useEffect(() => watchConfig((c) => { setConfig(c); setConfigReady(true); }), []);
  useEffect(() => onAuthStateChanged(auth, (u) => setUser(u)), []);

  useEffect(() => {
    if (!user) { const v = user === null ? null : undefined; setProfile(v); setStaffDoc(v); setCondDoc(v); return undefined; }
    setProfile(undefined); setStaffDoc(undefined); setCondDoc(undefined);
    // Un "no existe" leído solo de la caché no es definitivo: se espera la respuesta del servidor.
    const u1 = onSnapshot(doc(db, 'users', user.uid), { includeMetadataChanges: true }, (s) => {
      if (!s.exists() && s.metadata.fromCache) return;
      setProfile(s.exists() ? { id: s.id, uid: s.id, ...s.data() } : null);
    }, () => setProfile(null));
    const u2 = onSnapshot(doc(db, 'admins', user.uid), { includeMetadataChanges: true }, (s) => {
      if (!s.exists() && s.metadata.fromCache) return;
      setStaffDoc(s.exists() ? { id: s.id, ...s.data() } : null);
    }, (e) => { if (import.meta.env.DEV) console.warn('admins', e.code, e.message); setStaffDoc(null); });
    // Conductores: su cuenta la crea el equipo desde el panel (no se registran).
    const u3 = onSnapshot(doc(db, 'conductores', user.uid), { includeMetadataChanges: true }, (s) => {
      if (!s.exists() && s.metadata.fromCache) return;
      setCondDoc(s.exists() ? { id: s.id, ...s.data() } : null);
    }, () => setCondDoc(null));
    return () => { u1(); u2(); u3(); };
  }, [user]);

  const value = useMemo(() => {
    const principal = !!user && user.email === ADMIN_EMAIL;
    const isStaff = principal || (!!staffDoc && staffDoc.activo !== false);
    const isAdmin = principal || (isStaff && staffDoc?.rol === 'admin');
    const staff = isStaff ? {
      uid: user.uid,
      nombre: staffDoc?.nombre || user.displayName || (principal ? 'Administración' : 'Asistente'),
      rol: isAdmin ? 'admin' : 'asistente',
      email: user.email
    } : null;
    const conductor = condDoc && !condDoc.eliminado ? condDoc : null;
    const isConductor = !!conductor && conductor.activo !== false;
    return {
      user, profile, staff, isStaff, isAdmin, principal, conductor, isConductor, config, configReady, theme, setTheme, dark,
      loading: user === undefined || (!!user && (profile === undefined || (registrando && !profile) || (staffDoc === undefined && !principal) || condDoc === undefined))
    };
  }, [user, profile, staffDoc, condDoc, config, configReady, theme, dark, registrando]);

  if (import.meta.env.DEV) window.__mdSession = value;
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
