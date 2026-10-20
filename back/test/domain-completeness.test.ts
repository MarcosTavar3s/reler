import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Firestore } from 'firebase-admin/firestore';
import { buildApp } from '../src/app.js';
import { createAdminRepository, FirestoreAdminRepository } from '../src/admin/repository.js';
import { createSwapRepository, DomainError, FirestoreSwapRepository } from '../src/swaps/repository.js';
import { createUserRepository, FirestoreUserProfileRepository } from '../src/auth/user-repository.js';
import type { AuthenticatedUser } from '../src/auth/types.js';

function createInMemoryFirestore(initial: {
  users?: Record<string, Record<string, any>>;
  books?: Record<string, Record<string, any>>;
  swaps?: Record<string, Record<string, any>>;
  reviews?: Record<string, Record<string, any>>;
}) {
  const store: Record<string, Map<string, Record<string, any>>> = {
    users: new Map(Object.entries(initial.users ?? {})),
    books: new Map(Object.entries(initial.books ?? {})),
    swaps: new Map(Object.entries(initial.swaps ?? {})),
    reviews: new Map(Object.entries(initial.reviews ?? {})),
    swapRequests: new Map(),
  };

  function makeDocSnapshot(colName: string, id: string) {
    const col = store[colName] ?? new Map();
    const exists = col.has(id);
    const raw = col.get(id);
    const ref = makeDocRef(colName, id);
    return {
      id,
      exists,
      ref,
      data: () => (raw ? { ...raw } : undefined),
      get: (field: string) => {
        if (!raw) return undefined;
        return field.split('.').reduce((acc: any, part) => acc?.[part], raw);
      },
    };
  }

  function makeDocRef(colName: string, id: string): any {
    if (!store[colName]) store[colName] = new Map();
    return {
      id,
      get: vi.fn(async () => makeDocSnapshot(colName, id)),
      set: vi.fn(async (data: Record<string, any>, opts?: { merge?: boolean }) => {
        const current = store[colName].get(id) ?? {};
        store[colName].set(id, opts?.merge ? { ...current, ...data } : { ...data });
      }),
      update: vi.fn(async (patch: Record<string, any>) => {
        const current = store[colName].get(id) ?? {};
        store[colName].set(id, { ...current, ...patch });
      }),
      delete: vi.fn(async () => {
        store[colName].delete(id);
      }),
      collection: (subName: string) => makeCollection(`${colName}/${id}/${subName}`),
    };
  }

  function makeQuery(colName: string, filters: Array<(doc: Record<string, any>) => boolean> = []): any {
    return {
      where: (field: string, op: string, value: any) => {
        const nextFilter = (data: Record<string, any>) => {
          const fieldVal = field.split('.').reduce((acc: any, part) => acc?.[part], data);
          if (op === '==') return fieldVal === value;
          if (op === 'array-contains') return Array.isArray(fieldVal) && fieldVal.includes(value);
          if (op === 'in') return Array.isArray(value) && value.includes(fieldVal);
          return true;
        };
        return makeQuery(colName, [...filters, nextFilter]);
      },
      limit: () => makeQuery(colName, filters),
      get: vi.fn(async () => {
        const col = store[colName] ?? new Map();
        const docs = [...col.entries()]
          .filter(([, data]) => filters.every((fn) => fn(data)))
          .map(([id]) => makeDocSnapshot(colName, id));
        return { docs, empty: docs.length === 0, size: docs.length };
      }),
    };
  }

  function makeCollection(colName: string): any {
    if (!store[colName]) store[colName] = new Map();
    return {
      doc: (id = 'auto-' + Math.random().toString(36).slice(2, 9)) => makeDocRef(colName, id),
      where: (field: string, op: string, value: any) => makeQuery(colName).where(field, op, value),
    };
  }

  const db = {
    store,
    collection: (name: string) => makeCollection(name),
    getAll: async (...refs: any[]) => Promise.all(refs.map((r) => r.get())),
    batch: () => {
      const ops: Array<() => Promise<unknown>> = [];
      return {
        update: (ref: any, patch: Record<string, any>) => ops.push(() => ref.update(patch)),
        set: (ref: any, data: Record<string, any>, opts?: any) => ops.push(() => ref.set(data, opts)),
        delete: (ref: any) => ops.push(() => ref.delete()),
        commit: async () => {
          for (const op of ops) await op();
        },
      };
    },
    runTransaction: async (fn: (tx: any) => Promise<any>) => {
      const tx = {
        get: (refOrQuery: any) => refOrQuery.get(),
        getAll: (...refs: any[]) => Promise.all(refs.map((r) => r.get())),
        set: (ref: any, data: Record<string, any>, opts?: any) => ref.set(data, opts),
        update: (ref: any, patch: Record<string, any>) => ref.update(patch),
        create: (ref: any, data: Record<string, any>) => ref.set(data),
        delete: (ref: any) => ref.delete(),
      };
      return fn(tx);
    },
  };

  return db as unknown as Firestore & { store: typeof store };
}

describe('Frente 2 - Completude de domínio (Admin, Anti-spam, Perfil Público e LGPD)', () => {
  const apps: ReturnType<typeof buildApp>[] = [];
  afterEach(async () => {
    await Promise.all(apps.splice(0).map((app) => app.close()));
  });

  describe('Saneamento ao bloquear conta (FirestoreAdminRepository.setAccountDisabled)', () => {
    it('pausa livros disponíveis, cancela trocas abertas, restaura livros da contraparte e devolve créditos retidos', async () => {
      const db = createInMemoryFirestore({
        users: {
          'banned-user': { displayName: 'Banido', credits: 1, heldCredits: 0, disabled: false },
          'counterpart-user': { displayName: 'Contraparte', credits: 2, heldCredits: 1, disabled: false },
        },
        books: {
          'book-avail': { ownerId: 'banned-user', title: 'Livro Disponível', status: 'disponivel' },
          'book-banned-neg': { ownerId: 'banned-user', title: 'Livro em Negociação', status: 'em_negociacao' },
          'book-other-neg': { ownerId: 'counterpart-user', title: 'Livro da Contraparte', status: 'em_negociacao' },
        },
        swaps: {
          'swap-open-1': {
            participantIds: ['banned-user', 'counterpart-user'],
            requesterId: 'counterpart-user',
            ownerId: 'banned-user',
            bookId: 'book-banned-neg',
            offeredBookId: 'book-other-neg',
            swapType: 'credits',
            status: 'agendada',
          },
          'swap-done': {
            participantIds: ['banned-user', 'counterpart-user'],
            status: 'concluida',
          },
        },
      });

      const updateUser = vi.fn(async () => {});
      const revokeRefreshTokens = vi.fn(async () => {});
      const adminRepo = new FirestoreAdminRepository(db, { updateUser, revokeRefreshTokens });

      await adminRepo.setAccountDisabled('banned-user', true, 'admin-actor');

      expect(updateUser).toHaveBeenCalledWith('banned-user', { disabled: true });
      expect(db.store.users.get('banned-user')?.disabled).toBe(true);
      expect(db.store.books.get('book-avail')?.status).toBe('pausado');
      expect(db.store.books.get('book-banned-neg')?.status).toBe('pausado');
      expect(db.store.books.get('book-other-neg')?.status).toBe('disponivel');
      expect(db.store.swaps.get('swap-open-1')).toMatchObject({
        status: 'cancelada',
        cancelledBy: 'admin-actor',
      });
      expect(db.store.swaps.get('swap-done')?.status).toBe('concluida');
      expect(db.store.users.get('counterpart-user')).toMatchObject({
        credits: 3,
        heldCredits: 0,
      });
    });

    it('também executa o saneamento via createAdminRepository.setAccountDisabled', async () => {
      const db = createInMemoryFirestore({
        users: {
          'banned-2': { displayName: 'Banido 2', credits: 1, heldCredits: 0, disabled: false },
          'other-2': { displayName: 'Outro 2', credits: 0, heldCredits: 1, disabled: false },
        },
        books: {
          'b-1': { ownerId: 'banned-2', status: 'disponivel' },
          'b-2': { ownerId: 'other-2', status: 'em_negociacao' },
        },
        swaps: {
          's-1': {
            participants: ['other-2', 'banned-2'],
            proposerId: 'other-2',
            receiverId: 'banned-2',
            requestedBook: { id: 'b-1' },
            offeredBook: { id: 'b-2' },
            kind: 'doacao',
            status: 'aceita',
          },
        },
      });

      const service = createAdminRepository(db, {
        exists: vi.fn(async () => {}),
        setDisabled: vi.fn(async () => {}),
      });

      await service.setAccountDisabled('admin-1', 'banned-2', {
        requestId: '10000000-0000-4000-8000-000000000099',
        reason: 'Conta banida por fraude',
        disabled: true,
      });

      expect(db.store.books.get('b-1')?.status).toBe('pausado');
      expect(db.store.books.get('b-2')?.status).toBe('disponivel');
      expect(db.store.swaps.get('s-1')).toMatchObject({
        status: 'cancelada',
        cancelledBy: 'admin-1',
      });
      expect(db.store.users.get('other-2')).toMatchObject({
        credits: 1,
        heldCredits: 0,
      });
    });
  });

  describe('Limite anti-spam de 10 propostas pendentes simultâneas', () => {
    it('bloqueia com erro 429 quando o solicitante já possui 10 propostas pendentes', async () => {
      const pendingSwaps: Record<string, Record<string, any>> = {};
      for (let i = 0; i < 10; i++) {
        pendingSwaps[`swap-${i}`] = {
          participantIds: ['spammer', `owner-${i}`],
          participants: ['spammer', `owner-${i}`],
          requesterId: 'spammer',
          proposerId: 'spammer',
          status: 'pendente',
        };
      }

      const db = createInMemoryFirestore({
        users: {
          spammer: { credits: 5, heldCredits: 0 },
          'owner-target': { credits: 1, heldCredits: 0 },
        },
        books: {
          'target-book': { ownerId: 'owner-target', status: 'disponivel', exchangePreference: 'ambos' },
          'offered-book': { ownerId: 'spammer', status: 'disponivel', exchangePreference: 'ambos' },
        },
        swaps: pendingSwaps,
      });

      const swapRepo = new FirestoreSwapRepository(db);

      await expect(
        swapRepo.propose({
          requester: { uid: 'spammer' },
          requestedBookId: 'target-book',
          offeredBookId: 'offered-book',
        }),
      ).rejects.toMatchObject({
        statusCode: 429,
        message:
          'Você atingiu o limite de 10 propostas pendentes simultâneas. Aguarde resposta ou cancele uma solicitação antes de enviar outra.',
      });

      const swapService = createSwapRepository(db);
      await expect(
        swapService.propose('spammer', {
          requestedBookId: 'target-book',
          offeredBookId: 'offered-book',
        }),
      ).rejects.toBeInstanceOf(DomainError);
    });
  });

  describe('Perfil público com avaliações e autoexclusão LGPD (GET /auth/users/:uid/public e DELETE /auth/me)', () => {
    const authUser: AuthenticatedUser = {
      uid: 'reader-1',
      email: 'reader1@ufrn.edu.br',
      emailVerified: true,
      displayName: 'Leitor UFRN',
      photoURL: null,
    };

    it('retorna 200 com perfil público e até 20 avaliações ordenadas por data decrescente, ou 404 se desabilitado/inexistente', async () => {
      const db = createInMemoryFirestore({
        users: {
          'reader-1': {
            displayName: 'Leitor UFRN',
            bio: 'Fã de ficção científica',
            preferredLocation: 'UFRN - BCZM',
            role: 'Estudante • UFRN',
            ratingSum: 9,
            ratingCount: 2,
            completedSwaps: 4,
            favoriteGenres: ['Ficção Científica'],
          },
          'banned-reader': {
            displayName: 'Banido',
            disabled: true,
          },
        },
        reviews: {
          r1: {
            swapId: 's1',
            reviewerId: 'u2',
            targetId: 'reader-1',
            rating: 4,
            comment: 'Ótima troca!',
            createdAt: '2026-10-18T10:00:00.000Z',
          },
          r2: {
            swapId: 's2',
            authorId: 'u3',
            targetId: 'reader-1',
            rating: 5,
            feedback: 'Pontual na BCZM!',
            createdAt: '2026-10-19T12:00:00.000Z',
          },
        },
      });

      const userRepo = new FirestoreUserProfileRepository(db);
      const app = buildApp({
        verifyIdToken: vi.fn(async () => authUser),
        ensureProfile: vi.fn(async () => ({ ...authUser, credits: 1 })),
        userProfileRepository: userRepo,
      });
      apps.push(app);

      const resOk = await app.inject({
        method: 'GET',
        url: '/auth/users/reader-1/public',
      });
      expect(resOk.statusCode).toBe(200);
      expect(resOk.json()).toMatchObject({
        user: {
          uid: 'reader-1',
          displayName: 'Leitor UFRN',
          reputation: 4.5,
          ratingCount: 2,
          completedSwaps: 4,
        },
        reviews: [
          {
            id: 'r2',
            swapId: 's2',
            reviewerId: 'u3',
            targetId: 'reader-1',
            rating: 5,
            comment: 'Pontual na BCZM!',
            createdAt: '2026-10-19T12:00:00.000Z',
          },
          {
            id: 'r1',
            swapId: 's1',
            reviewerId: 'u2',
            targetId: 'reader-1',
            rating: 4,
            comment: 'Ótima troca!',
            createdAt: '2026-10-18T10:00:00.000Z',
          },
        ],
      });

      const resBanned = await app.inject({
        method: 'GET',
        url: '/auth/users/banned-reader/public',
      });
      expect(resBanned.statusCode).toBe(404);
      expect(resBanned.json()).toMatchObject({ message: 'Leitor não encontrado.' });

      const resMissing = await app.inject({
        method: 'GET',
        url: '/auth/users/non-existent/public',
      });
      expect(resMissing.statusCode).toBe(404);
      expect(resMissing.json()).toMatchObject({ message: 'Leitor não encontrado.' });
    });

    it('bloqueia DELETE /auth/me com 409 quando há troca aceita ou agendada em andamento', async () => {
      const db = createInMemoryFirestore({
        users: {
          'reader-1': { displayName: 'Leitor UFRN', credits: 1 },
        },
        swaps: {
          'swap-scheduled': {
            participantIds: ['reader-1', 'reader-2'],
            status: 'agendada',
          },
        },
      });

      const deleteUser = vi.fn(async () => {});
      const userRepo = createUserRepository(db, { deleteUser });
      const app = buildApp({
        verifyIdToken: vi.fn(async () => authUser),
        ensureProfile: userRepo.ensureProfile,
      });
      apps.push(app);

      const response = await app.inject({
        method: 'DELETE',
        url: '/auth/me',
        headers: { authorization: 'Bearer valid-token' },
      });

      expect(response.statusCode).toBe(409);
      expect(response.json()).toMatchObject({
        message:
          'Não é possível excluir a conta enquanto houver trocas aceitas ou encontros agendados em andamento. Conclua ou cancele essas negociações primeiro.',
      });
      expect(deleteUser).not.toHaveBeenCalled();
      expect(db.store.users.has('reader-1')).toBe(true);
    });

    it('conclui DELETE /auth/me com 204 cancelando propostas pendentes, excluindo livros e removendo usuário', async () => {
      const db = createInMemoryFirestore({
        users: {
          'reader-1': { displayName: 'Leitor UFRN', credits: 1 },
        },
        books: {
          'my-book-1': { ownerId: 'reader-1', status: 'disponivel' },
          'other-book-1': { ownerId: 'reader-2', status: 'em_negociacao' },
        },
        swaps: {
          'swap-pending': {
            participantIds: ['reader-1', 'reader-2'],
            bookId: 'other-book-1',
            offeredBookId: 'my-book-1',
            status: 'pendente',
          },
        },
      });

      const deleteUser = vi.fn(async () => {});
      const userRepo = new FirestoreUserProfileRepository(db, { deleteUser });
      const app = buildApp({
        verifyIdToken: vi.fn(async () => authUser),
        ensureProfile: userRepo.ensureProfile.bind(userRepo),
        userProfileRepository: userRepo,
      });
      apps.push(app);

      const response = await app.inject({
        method: 'DELETE',
        url: '/auth/me',
        headers: { authorization: 'Bearer valid-token' },
      });

      expect(response.statusCode).toBe(204);
      expect(db.store.swaps.get('swap-pending')).toMatchObject({
        status: 'cancelada',
        cancelledBy: 'reader-1',
      });
      expect(db.store.books.get('other-book-1')?.status).toBe('disponivel');
      expect(db.store.books.has('my-book-1')).toBe(false);
      expect(db.store.users.has('reader-1')).toBe(false);
      expect(deleteUser).toHaveBeenCalledWith('reader-1');
    });
  });
});
