import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildApp } from '../src/app.js';
import { AppError } from '../src/errors.js';
import type { AuthenticatedUser } from '../src/auth/types.js';
import type { BookService } from '../src/books/types.js';
import type { SwapService } from '../src/swaps/types.js';

const verifiedUser: AuthenticatedUser = {
  uid: 'user-123',
  email: 'reader@example.com',
  emailVerified: true,
  displayName: 'Leitor',
  photoURL: null,
};

const apps: ReturnType<typeof buildApp>[] = [];

function createApp(options: { user?: AuthenticatedUser; books?: Partial<BookService>; swaps?: Partial<SwapService> } = {}) {
  const app = buildApp(
    {
      verifyIdToken: vi.fn(async () => options.user ?? verifiedUser),
      ensureProfile: vi.fn(),
    },
    'http://localhost:3000',
    'demo-reler.appspot.com',
    { books: options.books as BookService, swaps: options.swaps as SwapService },
  );
  apps.push(app);
  return app;
}

const auth = { authorization: 'Bearer valid-token' };

afterEach(async () => {
  await Promise.all(apps.splice(0).map((app) => app.close()));
});

describe('autenticação das rotas de dados', () => {
  it('exige token em /books e /swaps', async () => {
    const app = createApp({ books: { list: vi.fn() }, swaps: { list: vi.fn() } });

    expect((await app.inject({ method: 'GET', url: '/books' })).statusCode).toBe(401);
    expect((await app.inject({ method: 'GET', url: '/swaps' })).statusCode).toBe(401);
  });

  it('bloqueia e-mail não verificado', async () => {
    const list = vi.fn();
    const app = createApp({ user: { ...verifiedUser, emailVerified: false }, books: { list } });

    const response = await app.inject({ method: 'GET', url: '/books', headers: auth });

    expect(response.statusCode).toBe(403);
    expect(list).not.toHaveBeenCalled();
  });
});

describe('POST /books', () => {
  const payload = {
    title: ' Dom Casmurro ',
    author: 'Machado de Assis',
    category: 'Literatura Brasileira',
    condition: 'novo',
    location: 'Natal - Praça de Mirassol',
    year: '2019',
    pages: '',
  };

  it('usa o uid do token, ignora campos de propriedade e normaliza o corpo', async () => {
    const create = vi.fn(async (_uid: string, input) => ({ id: 'b1', ...input }));
    const app = createApp({ books: { create } });

    const response = await app.inject({
      method: 'POST',
      url: '/books',
      headers: auth,
      payload: { ...payload, ownerId: 'someone-else', status: 'trocado' },
    });

    expect(response.statusCode).toBe(201);
    expect(create).toHaveBeenCalledTimes(1);
    const [uid, input] = create.mock.calls[0];
    expect(uid).toBe('user-123');
    expect(input).toMatchObject({ title: 'Dom Casmurro', year: 2019, conditionNotes: '' });
    expect(input.pages).toBeUndefined();
    expect(input).not.toHaveProperty('ownerId');
    expect(input).not.toHaveProperty('status');
  });

  it('rejeita categoria inválida e capa com esquema perigoso', async () => {
    const create = vi.fn();
    const app = createApp({ books: { create } });

    const badCategory = await app.inject({
      method: 'POST', url: '/books', headers: auth, payload: { ...payload, category: 'Outra' },
    });
    const badCover = await app.inject({
      method: 'POST', url: '/books', headers: auth, payload: { ...payload, coverUrl: 'javascript:alert(1)' },
    });

    expect(badCategory.statusCode).toBe(400);
    expect(badCover.statusCode).toBe(400);
    expect(create).not.toHaveBeenCalled();
  });
});

describe('erros de domínio', () => {
  it('converte AppError no formato { error: { code, message } }', async () => {
    const app = createApp({
      swaps: { accept: vi.fn().mockRejectedValue(new AppError(403, 'FORBIDDEN', 'Sem permissão.')) },
    });

    const response = await app.inject({ method: 'POST', url: '/swaps/abc/accept', headers: auth, payload: {} });

    expect(response.statusCode).toBe(403);
    expect(response.json()).toEqual({ error: { code: 'FORBIDDEN', message: 'Sem permissão.' } });
  });

  it('valida a nota na avaliação independente', async () => {
    const review = vi.fn();
    const app = createApp({ swaps: { review } });

    const response = await app.inject({
      method: 'POST', url: '/swaps/abc/reviews', headers: auth, payload: { rating: 9 },
    });

    expect(response.statusCode).toBe(400);
    expect(review).not.toHaveBeenCalled();
  });
});


describe('contratos de troca e doação', () => {
  it('retira o endpoint de conclusão unilateral', async () => {
    const app = createApp({ swaps: {} });
    const response = await app.inject({ method: 'POST', url: '/swaps/abc/complete', headers: auth, payload: {} });
    expect(response.statusCode).toBe(410);
    expect(response.json().error.code).toBe('BILATERAL_CONFIRMATION_REQUIRED');
  });
  it('aceita doação sem contrapartida, mas exige contrapartida na troca', async () => {
    const propose = vi.fn(async (_uid, input) => ({ id: 's1', ...input }));
    const app = createApp({ swaps: { propose } });
    const donation = await app.inject({ method: 'POST', url: '/swaps', headers: auth, payload: {
      kind: 'doacao', requestedBookId: 'b1', credits: 999, proposerId: 'c',
    } });
    expect(donation.statusCode).toBe(201);
    expect(propose.mock.calls[0][0]).toBe(verifiedUser.uid);
    expect(propose.mock.calls[0][1]).not.toHaveProperty('credits');
    expect((await app.inject({ method: 'POST', url: '/swaps', headers: auth, payload: { requestedBookId: 'b1' } })).statusCode).toBe(400);
    expect((await app.inject({ method: 'POST', url: '/swaps', headers: auth, payload: { kind: 'doacao', requestedBookId: 'b1', offeredBookId: 'b2' } })).statusCode).toBe(400);
  });
  it('valida códigos, tamanho de mensagem, fuso e versões', async () => {
    const confirm = vi.fn(); const sendMessage = vi.fn(); const meeting = vi.fn();
    const app = createApp({ swaps: { confirm, sendMessage, meeting } });
    for (const [path, payload] of [
      ['confirm-receipt', { code: 's1' }], ['messages', { text: ' ' }], ['messages', { text: 'x'.repeat(1001) }],
      ['meeting', { scheduledAt: 'amanhã', timeZone: 'America/Sao_Paulo', meetingPoint: 'Biblioteca', version: 1 }],
    ] as const) expect((await app.inject({ method: 'POST', url: '/swaps/abc/' + path, headers: auth, payload })).statusCode).toBe(400);
    expect(confirm).not.toHaveBeenCalled(); expect(sendMessage).not.toHaveBeenCalled(); expect(meeting).not.toHaveBeenCalled();
  });
  it('não confia em papel de moderador enviado no corpo', async () => {
    const resolve = vi.fn();
    const app = createApp({ swaps: { resolve } });
    const payload = { action: 'cancel', reason: 'Motivo documentado', moderator: true };
    expect((await app.inject({ method: 'POST', url: '/swaps/abc/incidents/resolve', headers: auth, payload })).statusCode).toBe(403);
    expect(resolve).not.toHaveBeenCalled();
    const moderatorApp = createApp({ user: { ...verifiedUser, moderator: true }, swaps: { resolve } });
    expect((await moderatorApp.inject({ method: 'POST', url: '/swaps/abc/incidents/resolve', headers: auth, payload })).statusCode).toBe(200);
    expect(resolve).toHaveBeenCalledWith(verifiedUser.uid, 'abc', 'cancel', 'Motivo documentado');
  });
});
