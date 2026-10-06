import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type { AuthenticatedUser } from './types.js';

declare module 'fastify' {
  interface FastifyRequest {
    authUser: AuthenticatedUser | null;
  }
}

export interface AuthDependencies {
  verifyIdToken: (idToken: string) => Promise<AuthenticatedUser>;
  ensureProfile: (user: AuthenticatedUser) => Promise<unknown>;
}

function unauthorized(reply: FastifyReply, code: string, message: string) {
  return reply.code(401).send({ error: { code, message } });
}

export function registerAuthRoutes(
  app: FastifyInstance,
  dependencies: AuthDependencies,
): void {
  app.decorateRequest('authUser', null);

  app.get(
    '/auth/me',
    {
      preHandler: async (request: FastifyRequest, reply: FastifyReply) => {
        const authorization = request.headers.authorization;
        const match = authorization?.match(/^Bearer ([^\s]+)$/i);

        if (!match) {
          return unauthorized(reply, 'UNAUTHENTICATED', 'Envie um Firebase ID token Bearer.');
        }

        try {
          request.authUser = await dependencies.verifyIdToken(match[1]);
        } catch {
          return unauthorized(reply, 'INVALID_TOKEN', 'O Firebase ID token é inválido ou expirou.');
        }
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
}
