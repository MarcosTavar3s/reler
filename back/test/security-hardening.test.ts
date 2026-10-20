import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFile } from 'node:fs/promises';
import { buildApp, type BuildAppOptions } from '../src/app.js';
import type { AuthenticatedUser } from '../src/auth/types.js';
import type { BookService } from '../src/books/types.js';

const verifiedUser: AuthenticatedUser = {
  uid: 'user-123',
  email: 'reader@ufrn.edu.br',
  emailVerified: true,
  displayName: 'Leitor UFRN',
  photoURL: null,
};

const authHeaders = { authorization: 'Bearer valid-token' };

const baseBookPayload = {
  title: 'Vidas Secas',
  author: 'Graciliano Ramos',
  category: 'Literatura Brasileira',
  condition: 'bom',
  location: 'Natal - UFRN (BCZM)',
};

const apps: ReturnType<typeof buildApp>[] = [];

function createTestApp(
  books: Partial<BookService> = {},
  options: BuildAppOptions = {},
) {
  const app = buildApp(
    {
      verifyIdToken: vi.fn(async () => verifiedUser),
      ensureProfile: vi.fn(),
    },
    'http://localhost:3000',
    'demo-reler.appspot.com',
    { books: books as BookService },
    options,
  );
  apps.push(app);
  return app;
}

afterEach(async () => {
  await Promise.all(apps.splice(0).map((app) => app.close()));
});

describe('Hardening HTTP e Rate Limiting', () => {
  it('inclui os headers de segurança em todas as respostas HTTP', async () => {
    const app = createTestApp();
    const response = await app.inject({ method: 'GET', url: '/health' });

    expect(response.statusCode).toBe(200);
    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['x-frame-options']).toBe('DENY');
    expect(response.headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
    expect(response.headers['permissions-policy']).toBe('camera=(self), geolocation=(self)');
  });

  it('bloqueia com HTTP 429 quando rateLimitMax é excedido dentro da janela', async () => {
    const app = createTestApp({}, { rateLimitMax: 3, rateLimitWindowMs: 60_000 });

    for (let i = 0; i < 3; i += 1) {
      const okRes = await app.inject({ method: 'GET', url: '/health', headers: authHeaders });
      expect(okRes.statusCode).toBe(200);
    }

    const blocked = await app.inject({ method: 'GET', url: '/health', headers: authHeaders });
    expect(blocked.statusCode).toBe(429);
    expect(blocked.json()).toEqual({
      message: 'Muitas requisições. Tente novamente em instantes.',
    });
  });
});

describe('Validação e normalização segura de coverUrl', () => {
  it('aceita provedores confiáveis (Google Books, OpenLibrary, Firebase Storage) e normaliza http:// do Google Books para https://', async () => {
    const create = vi.fn(async (_uid: string, input) => ({ id: 'book-1', ...input }));
    const app = createTestApp({ create });

    const validUrls: Array<{ input: string; expected: string }> = [
      {
        input: 'http://books.google.com/books/content?id=123&printsec=frontcover&img=1',
        expected: 'https://books.google.com/books/content?id=123&printsec=frontcover&img=1',
      },
      {
        input: 'http://books.googleusercontent.com/books/content?id=456',
        expected: 'https://books.googleusercontent.com/books/content?id=456',
      },
      {
        input: 'https://covers.openlibrary.org/b/id/8225261-L.jpg',
        expected: 'https://covers.openlibrary.org/b/id/8225261-L.jpg',
      },
      {
        input: 'https://firebasestorage.googleapis.com/v0/b/demo-reler.appspot.com/o/books%2Fuser-123%2Fcapa.webp?alt=media',
        expected: 'https://firebasestorage.googleapis.com/v0/b/demo-reler.appspot.com/o/books%2Fuser-123%2Fcapa.webp?alt=media',
      },
      {
        input: 'http://localhost:9199/v0/b/demo-reler.appspot.com/o/books%2Fuser-123%2Fcapa.jpg',
        expected: 'http://localhost:9199/v0/b/demo-reler.appspot.com/o/books%2Fuser-123%2Fcapa.jpg',
      },
    ];

    for (const { input, expected } of validUrls) {
      const response = await app.inject({
        method: 'POST',
        url: '/books',
        headers: authHeaders,
        payload: { ...baseBookPayload, coverUrl: input },
      });

      expect(response.statusCode, input).toBe(201);
      expect(create).toHaveBeenLastCalledWith(
        verifiedUser.uid,
        expect.objectContaining({ coverUrl: expected }),
      );
    }
  });

  it('rejeita com 400 URLs de domínios desconhecidos/rastreadores ou protocolos inseguros (javascript: / http:)', async () => {
    const create = vi.fn();
    const app = createTestApp({ create });

    const invalidUrls = [
      'javascript:alert(1)',
      'data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==',
      'https://tracker.evil.example.com/pixel.png',
      'http://covers.openlibrary.org/b/id/8225261-L.jpg',
      'http://firebasestorage.googleapis.com/v0/b/demo-reler.appspot.com/o/books%2Fcapa.jpg',
      'https://user:pass@books.google.com/books/content?id=123',
    ];

    for (const coverUrl of invalidUrls) {
      const response = await app.inject({
        method: 'POST',
        url: '/books',
        headers: authHeaders,
        payload: { ...baseBookPayload, coverUrl },
      });

      expect(response.statusCode, coverUrl).toBe(400);
      expect(response.json().error.code).toBe('INVALID_PAYLOAD');
    }

    expect(create).not.toHaveBeenCalled();
  });
});

describe('Regras de Storage e Índices do Firestore', () => {
  it('define regras para /books/{userId}/{fileName} mantendo /avatars/{userId}/{fileName}', async () => {
    const rules = await readFile(new URL('../../storage.rules', import.meta.url), 'utf8');
    expect(rules).toContain('match /avatars/{userId}/{fileName}');
    expect(rules).toContain('match /books/{userId}/{fileName}');
    expect(rules).toContain('allow read: if true;');
    expect(rules).toContain('allow create, update: if isOwner(userId) && isValidImageUpload();');
    expect(rules).toContain('allow delete: if isOwner(userId);');
  });

  it('inclui os índices compostos de notifications, swaps e reviews em firestore.indexes.json', async () => {
    const raw = await readFile(new URL('../../firestore.indexes.json', import.meta.url), 'utf8');
    const parsed = JSON.parse(raw) as {
      indexes: Array<{
        collectionGroup: string;
        fields: Array<{ fieldPath: string; order?: string; arrayConfig?: string }>;
      }>;
    };

    expect(parsed.indexes).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          collectionGroup: 'notifications',
          fields: [
            { fieldPath: 'swapId', order: 'ASCENDING' },
            { fieldPath: 'read', order: 'ASCENDING' },
          ],
        }),
        expect.objectContaining({
          collectionGroup: 'swaps',
          fields: [
            { fieldPath: 'status', order: 'ASCENDING' },
            { fieldPath: 'createdAt', order: 'DESCENDING' },
          ],
        }),
        expect.objectContaining({
          collectionGroup: 'reviews',
          fields: [
            { fieldPath: 'targetId', order: 'ASCENDING' },
            { fieldPath: 'createdAt', order: 'DESCENDING' },
          ],
        }),
      ]),
    );
  });
});
