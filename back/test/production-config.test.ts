import { describe, expect, it } from 'vitest';
import { configSchema } from '../src/config.js';

const production = {
  NODE_ENV: 'production',
  FIREBASE_PROJECT_ID: 'reler-4e38e',
  WEB_ORIGIN: 'https://reler.vercel.app',
  PORT: '10000',
};

describe('configuração de produção', () => {
  it('aceita a porta da plataforma e a origem HTTPS do frontend', () => {
    expect(configSchema.parse(production).PORT).toBe(10000);
  });
  it('recusa emuladores e projeto de demonstração', () => {
    for (const patch of [
      { FIREBASE_PROJECT_ID: 'demo-reler' },
      { FIREBASE_AUTH_EMULATOR_HOST: '127.0.0.1:9099', FIRESTORE_EMULATOR_HOST: '127.0.0.1:8080' },
    ]) expect(configSchema.safeParse({ ...production, ...patch }).success).toBe(false);
  });
  it('recusa origem ausente, local, inválida ou com caminho', () => {
    for (const WEB_ORIGIN of [undefined, 'http://localhost:3000', 'https://localhost', 'inválida', 'https://reler.vercel.app/', 'https://reler.vercel.app/perfil']) {
      expect(configSchema.safeParse({ ...production, WEB_ORIGIN }).success).toBe(false);
    }
  });
});
