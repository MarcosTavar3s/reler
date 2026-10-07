import Fastify from 'fastify';
import cors from '@fastify/cors';
import type { AuthDependencies } from './auth/routes.js';
import { registerAuthRoutes } from './auth/routes.js';

export function buildApp(
  authDependencies: AuthDependencies,
  webOrigin = 'http://localhost:3000',
  storageBucket = 'demo-reler.appspot.com',
) {
  const app = Fastify({ logger: true });

  app.register(cors, {
    origin: webOrigin,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Authorization', 'Content-Type'],
  });

  app.get('/health', async () => ({ status: 'ok' }));
  registerAuthRoutes(app, authDependencies, storageBucket);

  return app;
}
