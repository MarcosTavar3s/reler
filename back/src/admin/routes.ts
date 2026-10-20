import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { adminPreHandler, type VerifyIdToken } from '../auth/guard.js';
import { invalidPayload } from '../books/routes.js';
import type { AdminService } from './types.js';

// Aceita UIDs Firebase existentes sem permitir caminhos de documentos.
const querySchema = z.object({ cursor: z.string().min(1).max(1500).regex(/^[^/]+$/).optional() });
const userParams = z.object({ uid: z.string().min(1).max(128).regex(/^[^/]+$/) });
const actionSchema = z.object({ requestId: z.string().uuid(), reason: z.string().trim().min(5).max(500) });
const creditsSchema = actionSchema.extend({ amount: z.number().int().min(-1_000_000).max(1_000_000).refine(value => value !== 0, 'Informe uma quantidade diferente de zero.') });
const accountSchema = actionSchema.extend({ disabled: z.boolean() });

export function registerAdminRoutes(app: FastifyInstance, service: AdminService, verifyIdToken: VerifyIdToken) {
  const preHandler = adminPreHandler(verifyIdToken);
  app.post('/admin/users/:uid/credits', { preHandler }, async (request, reply) => {
    const params = userParams.safeParse(request.params), body = creditsSchema.safeParse(request.body);
    if (!params.success) return reply.code(400).send(invalidPayload(params.error));
    if (!body.success) return reply.code(400).send(invalidPayload(body.error));
    return { user: await service.adjustCredits(request.authUser!.uid, params.data.uid, body.data) };
  });
  app.post('/admin/users/:uid/account', { preHandler }, async (request, reply) => {
    const params = userParams.safeParse(request.params), body = accountSchema.safeParse(request.body);
    if (!params.success) return reply.code(400).send(invalidPayload(params.error));
    if (!body.success) return reply.code(400).send(invalidPayload(body.error));
    return { user: await service.setAccountDisabled(request.authUser!.uid, params.data.uid, body.data) };
  });
  app.get('/admin/users/:uid/history', { preHandler }, async (request, reply) => {
    const params = userParams.safeParse(request.params), query = querySchema.safeParse(request.query);
    if (!params.success) return reply.code(400).send(invalidPayload(params.error));
    if (!query.success) return reply.code(400).send(invalidPayload(query.error));
    return service.history(params.data.uid, query.data.cursor);
  });
  app.get('/admin/overview', { preHandler }, async () => ({ overview: await service.overview() }));
  for (const resource of ['users', 'incidents'] as const) {
    app.get('/admin/' + resource, { preHandler }, async (request, reply) => {
      const query = querySchema.safeParse(request.query);
      if (!query.success) return reply.code(400).send(invalidPayload(query.error));
      return service[resource](query.data.cursor);
    });
  }
}
