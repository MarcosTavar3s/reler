import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { authenticatePreHandler, unauthorized } from './guard.js';
import { isOwnCloudinaryAvatar } from '../uploads/cloudinary.js';
import type {
  AuthenticatedUser,
  PublicUserProfileResponse,
  PublicUserSummary,
  UserProfile,
  UserProfileRepository,
} from './types.js';

export interface AuthDependencies {
  verifyIdToken: (idToken: string) => Promise<AuthenticatedUser>;
  ensureProfile: (user: AuthenticatedUser) => Promise<unknown>;
  updateProfile?: (uid: string, data: Partial<UserProfile>) => Promise<unknown>;
  getById?: (uid: string) => Promise<PublicUserSummary | null>;
  getPublicProfileWithReviews?: (uid: string) => Promise<PublicUserProfileResponse | null>;
  deleteOwnAccount?: (uid: string) => Promise<void>;
  userProfileRepository?: UserProfileRepository;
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

const publicUidParamSchema = z.object({
  uid: z.string().trim().min(1).max(128).regex(/^[^/]+$/),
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
  cloudinaryCloudName?: string,
): void {
  app.decorateRequest('authUser', null);

  // Rota pública GET /auth/users/:uid/public - Perfil público do leitor com avaliações recentes
  app.get('/auth/users/:uid/public', async (request, reply) => {
    const parsedParams = publicUidParamSchema.safeParse(request.params);
    if (!parsedParams.success) {
      return reply.code(404).send({
        message: 'Leitor não encontrado.',
        error: { code: 'USER_NOT_FOUND', message: 'Leitor não encontrado.' },
      });
    }

    const { uid } = parsedParams.data;
    const ensureWithExtras = dependencies.ensureProfile as unknown as Partial<UserProfileRepository> | undefined;
    const repo = dependencies.userProfileRepository;

    const getPublicProfileWithReviews =
      (repo?.getPublicProfileWithReviews ? repo.getPublicProfileWithReviews.bind(repo) : undefined) ??
      dependencies.getPublicProfileWithReviews ??
      ensureWithExtras?.getPublicProfileWithReviews;

    if (getPublicProfileWithReviews) {
      const profileWithReviews = await getPublicProfileWithReviews(uid);
      if (!profileWithReviews) {
        return reply.code(404).send({
          message: 'Leitor não encontrado.',
          error: { code: 'USER_NOT_FOUND', message: 'Leitor não encontrado.' },
        });
      }
      return reply.code(200).send(profileWithReviews);
    }

    const getById =
      (repo?.getById ? repo.getById.bind(repo) : undefined) ??
      dependencies.getById ??
      ensureWithExtras?.getById;

    if (getById) {
      const user = await getById(uid);
      if (!user) {
        return reply.code(404).send({
          message: 'Leitor não encontrado.',
          error: { code: 'USER_NOT_FOUND', message: 'Leitor não encontrado.' },
        });
      }
      return reply.code(200).send({ user, reviews: [] });
    }

    return reply.code(404).send({
      message: 'Leitor não encontrado.',
      error: { code: 'USER_NOT_FOUND', message: 'Leitor não encontrado.' },
    });
  });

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
      return reply.send({ user: { ...(profile as UserProfile), admin: user.admin === true, moderator: user.admin === true || user.moderator === true } });
    },
  );

  // Rota DELETE /auth/me - Autoexclusão de conta (LGPD)
  app.delete(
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

      const ensureWithExtras = dependencies.ensureProfile as unknown as Partial<UserProfileRepository> | undefined;
      const repo = dependencies.userProfileRepository;
      const deleteOwnAccount =
        (repo?.deleteOwnAccount ? repo.deleteOwnAccount.bind(repo) : undefined) ??
        dependencies.deleteOwnAccount ??
        ensureWithExtras?.deleteOwnAccount;

      if (!deleteOwnAccount) {
        return reply.code(501).send({
          message: 'Exclusão de conta não configurada.',
          error: { code: 'NOT_IMPLEMENTED', message: 'Exclusão de conta não configurada.' },
        });
      }

      try {
        await deleteOwnAccount(user.uid);
        return reply.code(204).send();
      } catch (error) {
        const statusCode = (error as { statusCode?: number })?.statusCode;
        if (statusCode === 409) {
          const message =
            error instanceof Error
              ? error.message
              : 'Não é possível excluir a conta enquanto houver trocas aceitas ou encontros agendados em andamento. Conclua ou cancele essas negociações primeiro.';
          const code = (error as { code?: string })?.code ?? 'ACTIVE_SWAPS_CONFLICT';
          return reply.code(409).send({
            message,
            error: { code, message },
          });
        }
        throw error;
      }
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
        !isOwnAvatarUrl(parseResult.data.photoURL, user.uid, storageBucket) &&
        !(cloudinaryCloudName && isOwnCloudinaryAvatar(parseResult.data.photoURL, cloudinaryCloudName, user.uid))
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
        return reply.send({ user: { ...(updatedProfile as UserProfile), admin: user.admin === true, moderator: user.admin === true || user.moderator === true } });
      }

      return reply.code(501).send({
        error: { code: 'NOT_IMPLEMENTED', message: 'Atualização de perfil não configurada.' },
      });
    },
  );
}
