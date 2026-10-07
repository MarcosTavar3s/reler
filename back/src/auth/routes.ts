import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import type { AuthenticatedUser, UserProfile } from './types.js';

declare module 'fastify' {
  interface FastifyRequest {
    authUser: AuthenticatedUser | null;
  }
}

export interface AuthDependencies {
  verifyIdToken: (idToken: string) => Promise<AuthenticatedUser>;
  ensureProfile: (user: AuthenticatedUser) => Promise<unknown>;
  updateProfile?: (uid: string, data: Partial<UserProfile>) => Promise<unknown>;
}

function unauthorized(reply: FastifyReply, code: string, message: string) {
  return reply.code(401).send({ error: { code, message } });
}

async function authenticatePreHandler(
  request: FastifyRequest,
  reply: FastifyReply,
  verifyIdToken: (idToken: string) => Promise<AuthenticatedUser>,
) {
  const authorization = request.headers.authorization;
  const match = authorization?.match(/^Bearer ([^\s]+)$/i);

  if (!match) {
    return unauthorized(reply, 'UNAUTHENTICATED', 'Envie um Firebase ID token Bearer.');
  }

  try {
    request.authUser = await verifyIdToken(match[1]);
  } catch {
    return unauthorized(reply, 'INVALID_TOKEN', 'O Firebase ID token é inválido ou expirou.');
  }
}

const updateProfileSchema = z.object({
  displayName: z.string().trim().min(1, 'O nome deve ter pelo menos 1 caractere.').max(100).optional(),
  photoURL: z.string().url('URL de foto inválida.').optional(),
  preferredLocation: z.string().trim().min(1).max(200).optional(),
  role: z.string().trim().max(120).optional(),
  bio: z.string().trim().max(500).optional(),
  phone: z.string().trim().max(30).optional(),
  favoriteGenres: z.array(z.string().trim()).max(10).optional(),
});

function isOwnAvatarUrl(photoUrl: string, uid: string, storageBucket: string): boolean {
  try {
    const url = new URL(photoUrl);
    if (url.protocol !== 'https:' || url.hostname !== 'firebasestorage.googleapis.com') return false;

    const expectedPrefix = `/v0/b/${encodeURIComponent(storageBucket)}/o/`;
    if (!url.pathname.startsWith(expectedPrefix)) return false;

    const storedPath = decodeURIComponent(url.pathname.slice(expectedPrefix.length));
    return /^avatars\/[A-Za-z0-9_-]+\/avatar\.(jpg|png|webp)$/.test(storedPath)
      && storedPath.startsWith(`avatars/${uid}/`);
  } catch {
    return false;
  }
}

export function registerAuthRoutes(
  app: FastifyInstance,
  dependencies: AuthDependencies,
  storageBucket: string,
): void {
  app.decorateRequest('authUser', null);

  // Rota GET /auth/me - Obter ou inicializar perfil
  app.get(
    '/auth/me',
    {
      preHandler: async (request: FastifyRequest, reply: FastifyReply) => {
        await authenticatePreHandler(request, reply, dependencies.verifyIdToken);
      },
    },
    async (request, reply) => {
      const user = request.authUser;

      if (!user) {
        return unauthorized(reply, 'UNAUTHENTICATED', 'Autenticação necessária.');
      }

      if (!user.emailVerified) {
        return reply.code(403).send({
          error: {
            code: 'EMAIL_NOT_VERIFIED',
            message: 'Verifique seu e-mail antes de acessar sua conta.',
          },
        });
      }

      const profile = await dependencies.ensureProfile(user);
      return reply.send({ user: profile });
    },
  );

  // Rota PATCH /auth/profile - Atualizar informações do perfil do usuário autenticado
  app.patch(
    '/auth/profile',
    {
      preHandler: async (request: FastifyRequest, reply: FastifyReply) => {
        await authenticatePreHandler(request, reply, dependencies.verifyIdToken);
      },
    },
    async (request, reply) => {
      const user = request.authUser;

      if (!user) {
        return unauthorized(reply, 'UNAUTHENTICATED', 'Autenticação necessária.');
      }

      if (!user.emailVerified) {
        return reply.code(403).send({
          error: {
            code: 'EMAIL_NOT_VERIFIED',
            message: 'Verifique seu e-mail antes de alterar informações.',
          },
        });
      }

      const parseResult = updateProfileSchema.safeParse(request.body);
      if (!parseResult.success) {
        return reply.code(400).send({
          error: {
            code: 'INVALID_PAYLOAD',
            message: parseResult.error.issues[0]?.message || 'Dados inválidos fornecidos.',
          },
        });
      }

      if (
        parseResult.data.photoURL !== undefined &&
        !isOwnAvatarUrl(parseResult.data.photoURL, user.uid, storageBucket)
      ) {
        return reply.code(400).send({
          error: {
            code: 'INVALID_AVATAR_URL',
            message: 'A foto deve ser enviada pelo upload seguro da sua conta.',
          },
        });
      }

      if (dependencies.updateProfile) {
        const updatedProfile = await dependencies.updateProfile(user.uid, parseResult.data as Partial<UserProfile>);
        return reply.send({ user: updatedProfile });
      }

      return reply.code(501).send({
        error: { code: 'NOT_IMPLEMENTED', message: 'Atualização de perfil não configurada.' },
      });
    },
  );
}
