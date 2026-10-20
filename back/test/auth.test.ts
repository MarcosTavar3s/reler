import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildApp } from '../src/app.js';
import type { AuthenticatedUser } from '../src/auth/types.js';

const verifiedUser: AuthenticatedUser = {
  uid: 'user-123',
  email: 'reader@example.com',
  emailVerified: true,
  displayName: 'Leitor',
  photoURL: null,
};

const apps: ReturnType<typeof buildApp>[] = [];

function createTestApp(user: AuthenticatedUser = verifiedUser) {
  const app = buildApp({
    verifyIdToken: vi.fn(async () => user),
    ensureProfile: vi.fn(async (profileUser) => ({ ...profileUser, credits: 1 })),
    updateProfile: vi.fn(async (uid, data) => ({ ...verifiedUser, credits: 1, ...data })),
  });
  apps.push(app);
  return app;
}

afterEach(async () => {
  await Promise.all(apps.splice(0).map((app) => app.close()));
});

describe('GET /auth/me', () => {
  it('returns 401 when the Bearer token is missing', async () => {
    const app = createTestApp();
    const response = await app.inject({ method: 'GET', url: '/auth/me' });

    expect(response.statusCode).toBe(401);
    expect(response.json()).toMatchObject({
      error: { code: 'UNAUTHENTICATED' },
    });
  });

  it('returns 401 when Firebase rejects the token', async () => {
    const app = buildApp({
      verifyIdToken: vi.fn().mockRejectedValue(new Error('invalid token')),
      ensureProfile: vi.fn(),
    });
    apps.push(app);

    const response = await app.inject({
      method: 'GET',
      url: '/auth/me',
      headers: { authorization: 'Bearer invalid-token' },
    });

    expect(response.statusCode).toBe(401);
    expect(response.json()).toMatchObject({
      error: { code: 'INVALID_TOKEN' },
    });
  });

  it('rejects unverified email without creating a profile', async () => {
    const ensureProfile = vi.fn();
    const app = buildApp({
      verifyIdToken: vi.fn(async () => ({ ...verifiedUser, emailVerified: false })),
      ensureProfile,
    });
    apps.push(app);

    const response = await app.inject({
      method: 'GET',
      url: '/auth/me',
      headers: { authorization: 'Bearer valid-token' },
    });

    expect(response.statusCode).toBe(403);
    expect(response.json()).toMatchObject({
      error: { code: 'EMAIL_NOT_VERIFIED' },
    });
    expect(ensureProfile).not.toHaveBeenCalled();
  });

  it('returns the verified user profile and initial credits', async () => {
    const app = createTestApp();
    const response = await app.inject({
      method: 'GET',
      url: '/auth/me',
      headers: { authorization: 'Bearer valid-token' },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      user: { ...verifiedUser, credits: 1, admin: false, moderator: false },
    });
  });

  it('allows browser requests only from the configured web origin', async () => {
    const app = createTestApp();
    const response = await app.inject({
      method: 'GET',
      url: '/health',
      headers: { origin: 'http://localhost:3000' },
    });

    expect(response.headers['access-control-allow-origin']).toBe('http://localhost:3000');
  });
});

describe('PATCH /auth/profile', () => {
  it('updates and returns profile when user is authenticated', async () => {
    const app = createTestApp();
    const response = await app.inject({
      method: 'PATCH',
      url: '/auth/profile',
      headers: { authorization: 'Bearer valid-token' },
      payload: {
        displayName: 'Novo Nome',
        preferredLocation: 'UFRN - BCZM',
        bio: 'Estudante de Engenharia',
      },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      user: {
        uid: 'user-123',
        displayName: 'Novo Nome',
        preferredLocation: 'UFRN - BCZM',
        bio: 'Estudante de Engenharia',
      },
    });
  });

  it('returns 401 when token is missing', async () => {
    const app = createTestApp();
    const response = await app.inject({
      method: 'PATCH',
      url: '/auth/profile',
      payload: { displayName: 'Novo Nome' },
    });

    expect(response.statusCode).toBe(401);
  });

  it('rejects avatar URLs that were not uploaded to the authenticated user path', async () => {
    const app = createTestApp();
    const response = await app.inject({
      method: 'PATCH',
      url: '/auth/profile',
      headers: { authorization: 'Bearer valid-token' },
      payload: {
        photoURL: 'https://example.com/untrusted-avatar.png',
      },
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toMatchObject({
      error: { code: 'INVALID_AVATAR_URL' },
    });
  });

  it('accepts an avatar URL in the authenticated user storage path', async () => {
    const app = createTestApp();
    const response = await app.inject({
      method: 'PATCH',
      url: '/auth/profile',
      headers: { authorization: 'Bearer valid-token' },
      payload: {
        photoURL:
          'https://firebasestorage.googleapis.com/v0/b/demo-reler.appspot.com/o/avatars%2Fuser-123%2Favatar.webp?alt=media',
      },
    });

    expect(response.statusCode).toBe(200);
  });
});
