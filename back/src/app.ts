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
import { registerUploadRoutes } from './uploads/routes.js';
import type { ImageUploadService } from './uploads/cloudinary.js';

export interface DomainServices {
  admin?: AdminService;
  books?: BookService;
  swaps?: SwapService;
  rateLimitMax?: number;
  rateLimitWindowMs?: number;
}

export interface BuildAppOptions {
  imageUploads?: ImageUploadService;
  webOrigin?: string;
  storageBucket?: string;
  services?: DomainServices;
  rateLimitMax?: number;
  rateLimitWindowMs?: number;
}

export function buildApp(
  authDependencies: AuthDependencies,
  webOriginOrOptions: string | BuildAppOptions = 'http://localhost:3000',
  storageBucket = 'demo-reler.appspot.com',
  services: DomainServices = {},
  options: BuildAppOptions = {},
) {
  const isOptionsObject = typeof webOriginOrOptions === 'object' && webOriginOrOptions !== null;
  const resolvedWebOrigin = isOptionsObject
    ? (webOriginOrOptions.webOrigin ?? 'http://localhost:3000')
    : webOriginOrOptions;
  const resolvedStorageBucket = isOptionsObject
    ? (webOriginOrOptions.storageBucket ?? storageBucket)
    : storageBucket;
  const resolvedServices = isOptionsObject
    ? (webOriginOrOptions.services ?? services)
    : services;
  const rateLimitMax =
    (isOptionsObject ? webOriginOrOptions.rateLimitMax : options.rateLimitMax) ??
    resolvedServices.rateLimitMax ??
    250;
  const rateLimitWindowMs =
    (isOptionsObject ? webOriginOrOptions.rateLimitWindowMs : options.rateLimitWindowMs) ??
    resolvedServices.rateLimitWindowMs ??
    60_000;

  const app = Fastify({ logger: { redact: ['req.headers.authorization'] }, bodyLimit: 1048576 });
  const rateLimitBuckets = new Map<string, { count: number; resetAt: number }>();

  app.addHook('onRequest', async (request, reply) => {
    const now = Date.now();
    if (rateLimitBuckets.size > 5_000) {
      for (const [key, bucket] of rateLimitBuckets) {
        if (bucket.resetAt <= now) rateLimitBuckets.delete(key);
      }
    }

    const clientKey = `${request.ip}:${request.headers.authorization ?? 'anon'}`;
    const existing = rateLimitBuckets.get(clientKey);
    if (!existing || existing.resetAt <= now) {
      rateLimitBuckets.set(clientKey, { count: 1, resetAt: now + rateLimitWindowMs });
      return;
    }

    existing.count += 1;
    if (existing.count > rateLimitMax) {
      return reply.code(429).send({ message: 'Muitas requisições. Tente novamente em instantes.' });
    }
  });

  app.addHook('onSend', async (_request, reply, payload) => {
    reply.header('Cache-Control', 'no-store');
    reply.header('X-Content-Type-Options', 'nosniff');
    reply.header('X-Frame-Options', 'DENY');
    reply.header('Referrer-Policy', 'strict-origin-when-cross-origin');
    reply.header('Permissions-Policy', 'camera=(self), geolocation=(self)');
    return payload;
  });

  app.register(cors, {
    origin: resolvedWebOrigin,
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
  const imageUploads = isOptionsObject ? webOriginOrOptions.imageUploads : options.imageUploads;
  registerAuthRoutes(app, authDependencies, resolvedStorageBucket, imageUploads?.cloudName);
  registerUploadRoutes(app, authDependencies.verifyIdToken, imageUploads);
  if (resolvedServices.admin) registerAdminRoutes(app, resolvedServices.admin, authDependencies.verifyIdToken);
  if (resolvedServices.books) registerBookRoutes(app, resolvedServices.books, authDependencies.verifyIdToken);
  if (resolvedServices.swaps) registerSwapRoutes(app, resolvedServices.swaps, authDependencies.verifyIdToken);

  return app;
}
