import Fastify from 'fastify';
import cors from '@fastify/cors';
import type { AuthDependencies } from './auth/routes.js';
import { registerAuthRoutes } from './auth/routes.js';
import { registerBookRoutes } from './books/routes.js';
import type { BookService } from './books/types.js';
import { AppError } from './errors.js';
import { registerSwapRoutes } from './swaps/routes.js';
import type { SwapService } from './swaps/types.js';
import type { AdminService } from './admin/types.js';
import { registerAdminRoutes } from './admin/routes.js';

export interface DomainServices {
  admin?: AdminService;
  books?: BookService;
  swaps?: SwapService;
}

export function buildApp(
  authDependencies: AuthDependencies,
  webOrigin = 'http://localhost:3000',
  storageBucket = 'demo-reler.appspot.com',
  services: DomainServices = {},
) {
  const app = Fastify({ logger: true });

  app.register(cors, {
    origin: webOrigin,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Authorization', 'Content-Type'],
  });

  app.setErrorHandler((error, request, reply) => {
    if (error instanceof AppError) {
      return reply.code(error.statusCode).send({ error: { code: error.code, message: error.message } });
    }

    const statusCode = (error as { statusCode?: number }).statusCode;
    if (statusCode && statusCode < 500) {
      return reply
        .code(statusCode)
        .send({ error: { code: 'BAD_REQUEST', message: 'Requisição inválida.' } });
    }

    request.log.error(error);
    return reply
      .code(500)
      .send({ error: { code: 'INTERNAL_ERROR', message: 'Erro interno do servidor.' } });
  });

  app.get('/health', async () => ({ status: 'ok' }));
  registerAuthRoutes(app, authDependencies, storageBucket);
  if (services.admin) registerAdminRoutes(app, services.admin, authDependencies.verifyIdToken);
  if (services.books) registerBookRoutes(app, services.books, authDependencies.verifyIdToken);
  if (services.swaps) registerSwapRoutes(app, services.swaps, authDependencies.verifyIdToken);

  return app;
}
