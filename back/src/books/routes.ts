import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { verifiedUserPreHandler, type VerifyIdToken } from '../auth/guard.js';
import { BOOK_CATEGORIES, BOOK_CONDITIONS, type BookService } from './types.js';

export const idParamSchema = z.object({
  id: z.string().regex(/^[A-Za-z0-9_-]{1,128}$/, 'Identificador inválido.'),
});

const optionalInt = (max: number, label: string) =>
  z.preprocess(
    (value) => (value === '' || value === null || value === undefined ? undefined : Number(value)),
    z.number({ invalid_type_error: `${label} inválido.` }).int().min(0).max(max).optional(),
  );

// Capas enviadas pelo usuário chegam como data URL (já reduzidas pelo cliente); o limite
// protege o teto de 1 MiB de um documento do Firestore.
const coverUrlSchema = z
  .string()
  .max(400_000, 'A imagem da capa é grande demais.')
  .refine(
    (value) => value === '' || /^https?:\/\//i.test(value) || /^data:image\/(png|jpeg|webp|gif);base64,/i.test(value),
    'URL de capa inválida.',
  );

const bookSchema = z.object({
  exchangePreference: z.enum(['troca', 'doacao', 'ambos']).default('ambos'),
  title: z.string().trim().min(1, 'Informe o título do livro.').max(200),
  author: z.string().trim().min(1, 'Informe o autor do livro.').max(200),
  category: z.enum(BOOK_CATEGORIES),
  condition: z.enum(BOOK_CONDITIONS),
  conditionNotes: z.string().trim().max(500).default(''),
  isbn: z.string().trim().max(20).default(''),
  publisher: z.string().trim().max(200).default(''),
  year: optionalInt(2100, 'Ano'),
  pages: optionalInt(20000, 'Número de páginas'),
  coverUrl: coverUrlSchema.default(''),
  description: z.string().trim().max(4000).default(''),
  location: z.string().trim().min(1, 'Informe o local de encontro.').max(200),
});

// `.partial()` torna cada campo opcional e não aplica os defaults a campos ausentes,
// então uma edição parcial nunca sobrescreve o que não foi enviado.
const bookPatchSchema = bookSchema.partial();


const statusSchema = z.object({ status: z.enum(['disponivel', 'pausado']) });

export function invalidPayload(error: z.ZodError) {
  return {
    error: {
      code: 'INVALID_PAYLOAD',
      message: error.issues[0]?.message || 'Dados inválidos fornecidos.',
    },
  };
}

export function registerBookRoutes(
  app: FastifyInstance,
  service: BookService,
  verifyIdToken: VerifyIdToken,
): void {
  const preHandler = verifiedUserPreHandler(verifyIdToken);

  app.get('/books', { preHandler }, async (request) => {
    const books = await service.list(request.authUser!.uid);
    return { books };
  });

  app.post('/books', { preHandler }, async (request, reply) => {
    const parsed = bookSchema.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send(invalidPayload(parsed.error));

    const book = await service.create(request.authUser!.uid, parsed.data);
    return reply.code(201).send({ book });
  });

  app.patch('/books/:id', { preHandler }, async (request, reply) => {
    const params = idParamSchema.safeParse(request.params);
    if (!params.success) return reply.code(400).send(invalidPayload(params.error));
    const parsed = bookPatchSchema.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send(invalidPayload(parsed.error));

    const book = await service.update(request.authUser!.uid, params.data.id, parsed.data);
    return { book };
  });

  app.patch('/books/:id/status', { preHandler }, async (request, reply) => {
    const params = idParamSchema.safeParse(request.params);
    if (!params.success) return reply.code(400).send(invalidPayload(params.error));
    const parsed = statusSchema.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send(invalidPayload(parsed.error));

    const book = await service.setStatus(request.authUser!.uid, params.data.id, parsed.data.status);
    return { book };
  });

  app.delete('/books/:id', { preHandler }, async (request, reply) => {
    const params = idParamSchema.safeParse(request.params);
    if (!params.success) return reply.code(400).send(invalidPayload(params.error));

    await service.remove(request.authUser!.uid, params.data.id);
    return reply.code(204).send();
  });
}
