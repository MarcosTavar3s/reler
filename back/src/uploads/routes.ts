import type { FastifyInstance } from 'fastify';
import { verifiedUserPreHandler, type VerifyIdToken } from '../auth/guard.js';
import type { ImageUploadService } from './cloudinary.js';

export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

function isImage(data: Buffer, type: string) {
  if (type === 'image/jpeg') return data.length >= 3 && data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff;
  if (type === 'image/png') return data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  return type === 'image/webp' && data.length >= 12 && data.toString('ascii', 0, 4) === 'RIFF' && data.toString('ascii', 8, 12) === 'WEBP';
}

export function registerUploadRoutes(app: FastifyInstance, verifyIdToken: VerifyIdToken, images?: ImageUploadService) {
  app.register(async scope => {
    scope.addContentTypeParser(['image/jpeg', 'image/png', 'image/webp'], { parseAs: 'buffer', bodyLimit: MAX_IMAGE_BYTES }, (_request, body, done) => done(null, body));
    const buckets = new Map<string, { count: number; resetAt: number }>();
    const verify = verifiedUserPreHandler(verifyIdToken);
    scope.post<{ Params: { kind: string } }>('/uploads/:kind', {
      bodyLimit: MAX_IMAGE_BYTES,
      // Autentica antes de ler o corpo da imagem.
      onRequest: async (request, reply) => {
        await verify(request, reply);
        if (reply.sent) return reply;
        const now = Date.now();
        for (const [key, bucket] of buckets) if (bucket.resetAt <= now) buckets.delete(key);
        const uid = request.authUser!.uid;
        const bucket = buckets.get(uid) ?? { count: 0, resetAt: now + 60_000 };
        bucket.count += 1;
        buckets.set(uid, bucket);
        if (bucket.count > 10) return reply.code(429).send({ error: { code: 'UPLOAD_RATE_LIMIT', message: 'Aguarde um minuto antes de enviar mais imagens.' } });
      },
    }, async (request, reply) => {
      const { kind } = request.params;
      if (kind !== 'avatar' && kind !== 'book') return reply.code(400).send({ error: { code: 'INVALID_IMAGE_KIND', message: 'Tipo de imagem inválido.' } });
      const type = (request.headers['content-type'] ?? '').split(';')[0];
      if (!Buffer.isBuffer(request.body) || request.body.length === 0 || !isImage(request.body, type)) {
        return reply.code(400).send({ error: { code: 'INVALID_IMAGE', message: 'Envie uma imagem JPG, PNG ou WebP válida, de até 4 MB.' } });
      }
      if (!images) return reply.code(503).send({ error: { code: 'IMAGE_UPLOAD_UNAVAILABLE', message: 'O envio de imagens ainda não foi configurado.' } });
      const url = await images.upload(request.authUser!.uid, kind, request.body, type);
      return { url };
    });
  });
}
