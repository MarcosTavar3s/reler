export function validateProductionConfig(env) {
  const required = ['VITE_FIREBASE_API_KEY', 'VITE_FIREBASE_AUTH_DOMAIN', 'VITE_FIREBASE_PROJECT_ID', 'VITE_FIREBASE_STORAGE_BUCKET', 'VITE_FIREBASE_MESSAGING_SENDER_ID', 'VITE_FIREBASE_APP_ID'];
  const missing = required.filter(key => !env[key]?.trim());
  if (missing.length) throw new Error(`Configure as variáveis de produção: ${missing.join(', ')}.`);
  if (env.VITE_FIREBASE_AUTH_EMULATOR_HOST || env.VITE_FIRESTORE_EMULATOR_HOST || env.VITE_FIREBASE_PROJECT_ID.startsWith('demo-') || env.VITE_FIREBASE_API_KEY.includes('FakeKey')) {
    throw new Error('A build de produção não pode usar emuladores ou Firebase de demonstração.');
  }
  const apiUrl = env.VITE_API_URL || env.VITE_API_BASE_URL;
  let url;
  try { url = new URL(apiUrl); } catch { throw new Error('Configure VITE_API_URL com a URL HTTPS da API no Render.'); }
  if (url.protocol !== 'https:' || ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) || url.username || url.password || url.search || url.hash || url.pathname !== '/') {
    throw new Error('VITE_API_URL deve ser a origem HTTPS pública da API, sem caminho.');
  }
}
