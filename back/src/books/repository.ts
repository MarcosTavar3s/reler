import { FieldValue, type DocumentSnapshot, type Firestore } from 'firebase-admin/firestore';
import { loadUserSummaries } from '../auth/user-summary.js';
import { AppError } from '../errors.js';
import { distanceBetweenLocationsKm } from '../locations.js';
import type { BookInput, BookService, BookStatus, BookView } from './types.js';

/** Crédito concedido ao cadastrar um exemplar (regra do protótipo, centralizada aqui). */
export const CREDITS_PER_NEW_BOOK = 1;

const MAX_LISTED_BOOKS = 300;

function withoutUndefined<T extends object>(value: T): Partial<T> {
  return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined)) as Partial<T>;
}

export function createBookRepository(firestore: Firestore): BookService {
  const books = firestore.collection('books');
  const users = firestore.collection('users');

  async function toViews(docs: DocumentSnapshot[], viewerUid: string): Promise<BookView[]> {
    const ownerIds = docs.map((doc) => doc.get('ownerId') as string);
    const summaries = await loadUserSummaries(firestore, [...ownerIds, viewerUid]);
    const viewerLocation = summaries.get(viewerUid)?.preferredLocation;

    return docs.map((doc) => {
      const data = doc.data() ?? {};
      const owner = summaries.get(data.ownerId);

      return {
        id: doc.id,
        title: data.title,
        author: data.author,
        category: data.category,
        condition: data.condition,
        conditionNotes: data.conditionNotes ?? '',
        isbn: data.isbn ?? '',
        publisher: data.publisher ?? '',
        year: data.year,
        pages: data.pages,
        coverUrl: data.coverUrl ?? '',
        description: data.description ?? '',
        location: data.location,
        ownerId: data.ownerId,
        ownerName: owner?.name ?? 'Leitor da Comunidade',
        ownerAvatar: owner?.avatar ?? null,
        ownerReputation: owner?.reputation ?? 5,
        distanceKm: distanceBetweenLocationsKm(viewerLocation, data.location),
        status: data.status as BookStatus,
        createdAt: data.createdAt,
        updatedAt: data.updatedAt,
      };
    });
  }

  async function viewOne(bookId: string, viewerUid: string): Promise<BookView> {
    const snapshot = await books.doc(bookId).get();
    const [view] = await toViews([snapshot], viewerUid);
    return view;
  }

  /** Lê o livro dentro de uma transação e garante que ele existe e pertence a `uid`. */
  async function getOwnedBook(
    transaction: FirebaseFirestore.Transaction,
    uid: string,
    bookId: string,
  ) {
    const ref = books.doc(bookId);
    const snapshot = await transaction.get(ref);

    if (!snapshot.exists) {
      throw new AppError(404, 'BOOK_NOT_FOUND', 'Livro não encontrado.');
    }
    if (snapshot.get('ownerId') !== uid) {
      throw new AppError(403, 'FORBIDDEN', 'Você só pode alterar livros do seu próprio acervo.');
    }

    return { ref, snapshot };
  }

  return {
    async list(uid) {
      const snapshot = await books.orderBy('createdAt', 'desc').limit(MAX_LISTED_BOOKS).get();

      // Livros pausados de outras pessoas não aparecem no acervo comunitário.
      const visible = snapshot.docs.filter(
        (doc) => doc.get('ownerId') === uid || doc.get('status') !== 'pausado',
      );

      return toViews(visible, uid);
    },

    async create(uid, input) {
      const bookRef = books.doc();
      const userRef = users.doc(uid);

      await firestore.runTransaction(async (transaction) => {
        const userSnapshot = await transaction.get(userRef);
        if (!userSnapshot.exists) {
          throw new AppError(409, 'PROFILE_NOT_FOUND', 'Perfil não encontrado. Entre novamente.');
        }

        const now = new Date().toISOString();
        transaction.set(bookRef, {
          ...withoutUndefined(input),
          ownerId: uid,
          status: 'disponivel',
          createdAt: now,
          updatedAt: now,
        });
        transaction.update(userRef, {
          credits: FieldValue.increment(CREDITS_PER_NEW_BOOK),
          updatedAt: FieldValue.serverTimestamp(),
        });
      });

      return viewOne(bookRef.id, uid);
    },

    async update(uid, bookId, patch) {
      await firestore.runTransaction(async (transaction) => {
        const { ref } = await getOwnedBook(transaction, uid, bookId);
        transaction.update(ref, {
          ...withoutUndefined(patch),
          updatedAt: new Date().toISOString(),
        });
      });

      return viewOne(bookId, uid);
    },

    async setStatus(uid, bookId, status) {
      await firestore.runTransaction(async (transaction) => {
        const { ref, snapshot } = await getOwnedBook(transaction, uid, bookId);
        const current = snapshot.get('status');

        if (current !== 'disponivel' && current !== 'pausado') {
          throw new AppError(
            409,
            'INVALID_STATE',
            'Só é possível pausar ou reativar livros que não estão em negociação ou trocados.',
          );
        }

        transaction.update(ref, { status, updatedAt: new Date().toISOString() });
      });

      return viewOne(bookId, uid);
    },

    async remove(uid, bookId) {
      await firestore.runTransaction(async (transaction) => {
        const { ref, snapshot } = await getOwnedBook(transaction, uid, bookId);

        if (snapshot.get('status') === 'em_negociacao') {
          throw new AppError(
            409,
            'BOOK_IN_NEGOTIATION',
            'Este livro está em uma negociação. Cancele ou conclua a troca antes de removê-lo.',
          );
        }

        transaction.delete(ref);
      });
    },
  };
}
