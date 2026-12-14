import { initializeApp } from 'firebase/app';
import { getAuth, connectAuthEmulator } from 'firebase/auth';
import {
  initializeFirestore, connectFirestoreEmulator, persistentLocalCache, persistentMultipleTabManager, memoryLocalCache
} from 'firebase/firestore';
import { firebaseConfig } from '../firebase-config.js';

// Emuladores: `npm run dev` con VITE_EMU=1, o ?emu=1 en la URL (queda guardado en la sesión).
const qs = new URLSearchParams(location.search);
if (qs.get('emu') === '1') sessionStorage.setItem('md-emu', '1');
if (qs.get('emu') === '0') sessionStorage.removeItem('md-emu');
export const USE_EMU = import.meta.env.VITE_EMU === '1' || sessionStorage.getItem('md-emu') === '1';

export const app = initializeApp(USE_EMU ? { ...firebaseConfig, projectId: 'demo-mandaditos', apiKey: 'demo-key' } : firebaseConfig);
export const auth = getAuth(app);
export const db = initializeFirestore(app, {
  ignoreUndefinedProperties: true,
  localCache: USE_EMU ? memoryLocalCache() : persistentLocalCache({ tabManager: persistentMultipleTabManager() })
});

if (USE_EMU) {
  const host = location.hostname || '127.0.0.1';
  connectAuthEmulator(auth, `http://${host}:9099`, { disableWarnings: true });
  connectFirestoreEmulator(db, host, 8080);
}

/** Correo del administrador principal (también fijado en firestore.rules). */
export const ADMIN_EMAIL = 'admin@mandaditos.app';
