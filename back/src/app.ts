import Fastify from 'fastify';
import cors from '@fastify/cors';
import type { AuthDependencies } from './auth/routes.js';
import { registerAuthRoutes } from './auth/routes.js';

export function buildApp(
  authDependencies: AuthDependencies,
  webOrigin = 'http://localhost:3000',
) {
  const app = Fastify({ logger: true });

  app.register(cors, { origin: webOrigin, methods: ['GET', 'OPTIONS'] });
  app.get('/health', async () => ({ status: 'ok' }));
  registerAuthRoutes(app, authDependencies);

  return app;
}
