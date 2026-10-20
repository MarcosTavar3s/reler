import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { verifiedUserPreHandler, type VerifyIdToken } from '../auth/guard.js';
import { idParamSchema, invalidPayload } from '../books/routes.js';
import { AppError } from '../errors.js';
import type { SwapService } from './types.js';

const id = z.string().regex(/^[A-Za-z0-9_-]{1,128}$/, 'Identificador inválido.');
const proposeSchema = z.object({
  kind: z.enum(['troca', 'doacao']).default('troca'), requestedBookId: id, offeredBookId: id.optional(), requestId: z.string().uuid().optional(),
  meetingPoint: z.string().trim().max(200).optional(), message: z.string().trim().max(1000).optional(),
}).superRefine((data, ctx) => {
  if (data.kind === 'troca' && !data.offeredBookId) ctx.addIssue({ code: 'custom', path: ['offeredBookId'], message: 'Escolha o livro oferecido.' });
  if (data.kind === 'doacao' && data.offeredBookId) ctx.addIssue({ code: 'custom', path: ['offeredBookId'], message: 'Doação não inclui livro oferecido.' });
});
const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5), feedback: z.string().trim().max(500).default(''),
});
const messageSchema = z.object({
  text: z.string().trim().min(1, 'Digite uma mensagem.').max(1000),
  messageId: z.string().uuid().optional(),
});
const meetingSchema = z.object({
  scheduledAt: z.string().datetime({ offset: true }),
  timeZone: z.string().min(1).max(80),
  meetingPoint: z.string().trim().min(3).max(200),
  version: z.number().int().min(0),
});
const reasonSchema = z.object({ reason: z.string().trim().min(5).max(1000) });

export function registerSwapRoutes(app: FastifyInstance, service: SwapService, verifyIdToken: VerifyIdToken): void {
  const preHandler = verifiedUserPreHandler(verifyIdToken);
  app.get('/swaps', { preHandler }, async (r, reply) => {
    const q = z.object({ cursor: id.optional() }).safeParse(r.query);
    if (!q.success) return reply.code(400).send(invalidPayload(q.error));
    const swaps = await service.list(r.authUser!.uid, q.data.cursor);
    return { swaps, nextCursor: swaps.length === 50 ? swaps[swaps.length - 1].id : null };
  });
  app.get('/swaps/:id', { preHandler }, async (r, reply) => {
    const p = idParamSchema.safeParse(r.params);
    if (!p.success) return reply.code(400).send(invalidPayload(p.error));
    return { swap: await service.get(r.authUser!.uid, p.data.id) };
  });
  app.post('/swaps', { preHandler }, async (r, reply) => {
    const body = proposeSchema.safeParse(r.body);
    if (!body.success) return reply.code(400).send(invalidPayload(body.error));
    return reply.code(201).send({ swap: await service.propose(r.authUser!.uid, body.data) });
  });
  for (const action of ['accept', 'cancel', 'reject'] as const) {
    app.post('/swaps/:id/' + action, { preHandler }, async (r, reply) => {
      const p = idParamSchema.safeParse(r.params);
      if (!p.success) return reply.code(400).send(invalidPayload(p.error));
      return { swap: await service[action](r.authUser!.uid, p.data.id) };
    });
  }
  // Clientes antigos não podem concluir unilateralmente.
  app.post('/swaps/:id/complete', { preHandler }, async () => {
    throw new AppError(410, 'BILATERAL_CONFIRMATION_REQUIRED', 'Atualize o aplicativo e confirme a entrega com o código do outro leitor.');
  });
  app.post('/swaps/:id/meeting', { preHandler }, async (r, reply) => {
    const p = idParamSchema.safeParse(r.params); const b = meetingSchema.safeParse(r.body);
    if (!p.success) return reply.code(400).send(invalidPayload(p.error));
    if (!b.success) return reply.code(400).send(invalidPayload(b.error));
    return { swap: await service.meeting(r.authUser!.uid, p.data.id, b.data) };
  });
  app.post('/swaps/:id/meeting/accept', { preHandler }, async (r, reply) => {
    const p = idParamSchema.safeParse(r.params); const b = z.object({ version: z.number().int().min(1) }).safeParse(r.body);
    if (!p.success) return reply.code(400).send(invalidPayload(p.error));
    if (!b.success) return reply.code(400).send(invalidPayload(b.error));
    return { swap: await service.acceptMeeting(r.authUser!.uid, p.data.id, b.data.version) };
  });
  app.post('/swaps/:id/confirmation-token', { preHandler }, async (r, reply) => {
    const p = idParamSchema.safeParse(r.params);
    if (!p.success) return reply.code(400).send(invalidPayload(p.error));
    return service.token(r.authUser!.uid, p.data.id);
  });
  app.post('/swaps/:id/confirm-receipt', { preHandler }, async (r, reply) => {
    const p = idParamSchema.safeParse(r.params);
    const b = z.object({ code: z.string().trim().regex(/^[a-fA-F0-9]{10}$/, 'Digite os dez caracteres do código.') }).safeParse(r.body);
    if (!p.success) return reply.code(400).send(invalidPayload(p.error));
    if (!b.success) return reply.code(400).send(invalidPayload(b.error));
    return { swap: await service.confirm(r.authUser!.uid, p.data.id, b.data.code) };
  });
  app.post('/swaps/:id/reviews', { preHandler }, async (r, reply) => {
    const p = idParamSchema.safeParse(r.params); const b = reviewSchema.safeParse(r.body);
    if (!p.success) return reply.code(400).send(invalidPayload(p.error));
    if (!b.success) return reply.code(400).send(invalidPayload(b.error));
    return { swap: await service.review(r.authUser!.uid, p.data.id, b.data.rating, b.data.feedback) };
  });
  app.post('/swaps/:id/incidents', { preHandler }, async (r, reply) => {
    const p = idParamSchema.safeParse(r.params);
    const b = reasonSchema.extend({ source: z.enum(['conversa', 'finalizacao', 'troca']).default('troca') }).safeParse(r.body);
    if (!p.success) return reply.code(400).send(invalidPayload(p.error));
    if (!b.success) return reply.code(400).send(invalidPayload(b.error));
    return { swap: await service.incident(r.authUser!.uid, p.data.id, b.data.reason, b.data.source) };
  });
  app.post('/swaps/:id/incidents/resolve', { preHandler }, async (r, reply) => {
    if (!r.authUser!.moderator && !r.authUser!.admin) throw new AppError(403, 'FORBIDDEN', 'Apenas moderadores podem resolver incidentes.');
    const p = idParamSchema.safeParse(r.params);
    const b = reasonSchema.extend({ action: z.enum(['resume', 'cancel']) }).safeParse(r.body);
    if (!p.success) return reply.code(400).send(invalidPayload(p.error));
    if (!b.success) return reply.code(400).send(invalidPayload(b.error));
    await service.resolve(r.authUser!.uid, p.data.id, b.data.action, b.data.reason);
    return { success: true };
  });
  app.get('/swaps/:id/messages', { preHandler }, async (r, reply) => {
    const p = idParamSchema.safeParse(r.params); const q = z.object({ cursor: id.optional() }).safeParse(r.query);
    if (!p.success) return reply.code(400).send(invalidPayload(p.error));
    if (!q.success) return reply.code(400).send(invalidPayload(q.error));
    return service.messages(r.authUser!.uid, p.data.id, q.data.cursor);
  });
  app.post('/swaps/:id/messages', { preHandler }, async (r, reply) => {
    const p = idParamSchema.safeParse(r.params); const b = messageSchema.safeParse(r.body);
    if (!p.success) return reply.code(400).send(invalidPayload(p.error));
    if (!b.success) return reply.code(400).send(invalidPayload(b.error));
    return reply.code(201).send({ message: await service.sendMessage(r.authUser!.uid, p.data.id, b.data.text, b.data.messageId) });
  });
  app.post('/swaps/:id/read', { preHandler }, async (r, reply) => {
    const p = idParamSchema.safeParse(r.params); const b = z.object({ timestamp: z.string().datetime() }).safeParse(r.body);
    if (!p.success) return reply.code(400).send(invalidPayload(p.error));
    if (!b.success) return reply.code(400).send(invalidPayload(b.error));
    await service.read(r.authUser!.uid, p.data.id, b.data.timestamp);
    return { success: true };
  });
}
