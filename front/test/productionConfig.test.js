import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateProductionConfig } from '../productionConfig.js';

const env = {
  VITE_API_URL: 'https://reler-api.onrender.com',
  VITE_FIREBASE_API_KEY: 'public-web-key',
  VITE_FIREBASE_AUTH_DOMAIN: 'reler-4e38e.firebaseapp.com',
  VITE_FIREBASE_PROJECT_ID: 'reler-4e38e',
  VITE_FIREBASE_STORAGE_BUCKET: 'reler-4e38e.firebasestorage.app',
  VITE_FIREBASE_MESSAGING_SENDER_ID: '71864567999',
  VITE_FIREBASE_APP_ID: '1:71864567999:web:test',
};

test('produção aceita API pública e configuração real sem emuladores', () => {
  assert.doesNotThrow(() => validateProductionConfig(env));
});

test('produção recusa API ausente, local, HTTP ou com credenciais', () => {
  for (const url of ['', 'http://localhost:3001', 'https://localhost', 'https://127.0.0.1', 'http://api.example.com', 'https://user:secret@api.example.com', 'https://api.example.com/path']) {
    assert.throws(() => validateProductionConfig({ ...env, VITE_API_URL: url }));
  }
});

test('produção recusa Firebase incompleto, demo e emuladores', () => {
  for (const patch of [{ VITE_FIREBASE_APP_ID: '' }, { VITE_FIREBASE_PROJECT_ID: 'demo-reler' }, { VITE_FIREBASE_AUTH_EMULATOR_HOST: '127.0.0.1:9099' }, { VITE_FIRESTORE_EMULATOR_HOST: '127.0.0.1:8080' }]) {
    assert.throws(() => validateProductionConfig({ ...env, ...patch }));
  }
});
