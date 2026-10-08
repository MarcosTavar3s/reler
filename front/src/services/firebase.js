import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';
import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  connectAuthEmulator,
  GoogleAuthProvider,
} from 'firebase/auth';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyFakeKeyForLocalDevelopment123456789',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'demo-reler.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'demo-reler',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'demo-reler.appspot.com',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '123456789012',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:123456789012:web:abcdef123456',
};

// Inicializa a aplicação Firebase garantindo instância única
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// Instância do Firebase Auth
export const auth = getAuth(app);
// Arquivos de perfil são enviados apenas para o bucket controlado pelo projeto.
export const storage = getStorage(app);

// Conecta ao emulador de Auth caso esteja configurado no .env
const emulatorHost = import.meta.env.VITE_FIREBASE_AUTH_EMULATOR_HOST;

if (emulatorHost && !window.__FIREBASE_AUTH_EMULATOR_CONNECTED__) {
  try {
    const emulatorUrl = emulatorHost.startsWith('http') 
      ? emulatorHost 
      : `http://${emulatorHost}`;
    
    connectAuthEmulator(auth, emulatorUrl, { disableWarnings: true });
    window.__FIREBASE_AUTH_EMULATOR_CONNECTED__ = true;
    console.info(`[Firebase] Conectado ao Auth Emulator em ${emulatorUrl}`);
  } catch (err) {
    console.warn('[Firebase] Aviso ao conectar ao Auth Emulator:', err.message);
  }
}

// Provedor de autenticação com Google
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account',
});

export default app;

export const db = getFirestore(app);
const firestoreHost = import.meta.env.VITE_FIRESTORE_EMULATOR_HOST
  || (import.meta.env.VITE_FIREBASE_AUTH_EMULATOR_HOST ? '127.0.0.1:8080' : null);
if (firestoreHost && !window.__FIRESTORE_EMULATOR_CONNECTED__) {
  const [host, port] = firestoreHost.replace(/^https?:\/\//, '').split(':');
  connectFirestoreEmulator(db, host, Number(port || 8080));
  window.__FIRESTORE_EMULATOR_CONNECTED__ = true;
}
