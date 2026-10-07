import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { verifiedUserPreHandler, type VerifyIdToken } from '../auth/guard.js';
import { idParamSchema, invalidPayload } from '../books/routes.js';
import type { SwapService } from './types.js';

const bookId = z.string().regex(/^[A-Za-z0-9_-]{1,128}$/, 'Identificador de livro inválido.');

const proposeSchema = z.object({
  requestedBookId: bookId,
  offeredBookId: bookId,
  meetingPoint: z.string().trim().max(200).optional(),
  message: z.string().trim().max(1000).optional(),
});

const completeSchema = z.object({
  rating: z.number().int().min(1, 'A nota deve ser de 1 a 5.').max(5, 'A nota deve ser de 1 a 5.'),
  feedback: z.string().trim().max(500).default(''),
});

const messageSchema = z.object({
  text: z.string().trim().min(1, 'Digite uma mensagem.').max(1000, 'A mensagem é longa demais.'),
});

export function registerSwapRoutes(
  app: FastifyInstance,
  service: SwapService,
  verifyIdToken: VerifyIdToken,
): void {
  const preHandler = verifiedUserPreHandler(verifyIdToken);

  app.get('/swaps', { preHandler }, async (request) => {
    const swaps = await service.list(request.authUser!.uid);
    return { swaps };
  });

  app.post('/swaps', { preHandler }, async (request, reply) => {
    const parsed = proposeSchema.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send(invalidPayload(parsed.error));

    const swap = await service.propose(request.authUser!.uid, parsed.data);
    return reply.code(201).send({ swap });
  });

  app.post('/swaps/:id/accept', { preHandler }, async (request, reply) => {
    const params = idParamSchema.safeParse(request.params);
    if (!params.success) return reply.code(400).send(invalidPayload(params.error));

    const swap = await service.accept(request.authUser!.uid, params.data.id);
    return { swap };
  });

  app.post('/swaps/:id/cancel', { preHandler }, async (request, reply) => {
    const params = idParamSchema.safeParse(request.params);
    if (!params.success) return reply.code(400).send(invalidPayload(params.error));

    const swap = await service.cancel(request.authUser!.uid, params.data.id);
    return { swap };
  });

  app.post('/swaps/:id/complete', { preHandler }, async (request, reply) => {
    const params = idParamSchema.safeParse(request.params);
    if (!params.success) return reply.code(400).send(invalidPayload(params.error));
    const parsed = completeSchema.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send(invalidPayload(parsed.error));

    const swap = await service.complete(
      request.authUser!.uid,
      params.data.id,
      parsed.data.rating,
      parsed.data.feedback,
    );
    return { swap };
  });

  app.post('/swaps/:id/messages', { preHandler }, async (request, reply) => {
    const params = idParamSchema.safeParse(request.params);
    if (!params.success) return reply.code(400).send(invalidPayload(params.error));
    const parsed = messageSchema.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send(invalidPayload(parsed.error));

    const message = await service.sendMessage(request.authUser!.uid, params.data.id, parsed.data.text);
    return reply.code(201).send({ message });
  });
}
