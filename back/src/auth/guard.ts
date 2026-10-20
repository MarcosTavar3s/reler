import type { FastifyReply, FastifyRequest } from 'fastify';
import type { AuthenticatedUser } from './types.js';

declare module 'fastify' {
  interface FastifyRequest {
    authUser: AuthenticatedUser | null;
  }
}

export type VerifyIdToken = (idToken: string) => Promise<AuthenticatedUser>;

export function unauthorized(reply: FastifyReply, code: string, message: string) {
  return reply.code(401).send({ error: { code, message } });
}

export async function authenticatePreHandler(
  request: FastifyRequest,
  reply: FastifyReply,
  verifyIdToken: VerifyIdToken,
) {
  const authorization = request.headers.authorization;
  const match = authorization?.match(/^Bearer ([^\s]+)$/i);

  if (!match) {
    return unauthorized(reply, 'UNAUTHENTICATED', 'Envie um Firebase ID token Bearer.');
  }

  try {
    request.authUser = await verifyIdToken(match[1]);
  } catch (error) {
    if ((error as { code?: string }).code === 'auth/user-disabled') {
      return reply.code(403).send({ error: { code: 'ACCOUNT_DISABLED', message: 'Sua conta foi bloqueada por um administrador.' } });
    }
    return unauthorized(reply, 'INVALID_TOKEN', 'O Firebase ID token é inválido ou expirou.');
  }
  if (request.authUser.disabled === true) {
    return reply.code(403).send({ error: { code: 'ACCOUNT_DISABLED', message: 'Sua conta foi bloqueada por um administrador.' } });
  }
}

/** preHandler que exige token válido e e-mail verificado. Popula `request.authUser`. */
export function verifiedUserPreHandler(verifyIdToken: VerifyIdToken) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    await authenticatePreHandler(request, reply, verifyIdToken);
    if (reply.sent) return reply;

    if (!request.authUser?.emailVerified) {
      return reply.code(403).send({
        error: {
          code: 'EMAIL_NOT_VERIFIED',
          message: 'Verifique seu e-mail antes de acessar sua conta.',
        },
      });
    }
  };
}

/** A permissão administrativa vem exclusivamente do token validado pelo Firebase. */
export function adminPreHandler(verifyIdToken: VerifyIdToken) {
  const verified = verifiedUserPreHandler(verifyIdToken);
  return async (request: FastifyRequest, reply: FastifyReply) => {
    await verified(request, reply);
    if (reply.sent) return reply;
    if (request.authUser?.admin !== true) {
      return reply.code(403).send({ error: { code: 'ADMIN_REQUIRED', message: 'Acesso exclusivo para administradores.' } });
    }
  };
}
