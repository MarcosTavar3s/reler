import { randomUUID } from 'node:crypto';
import {
  FieldValue,
  type DocumentSnapshot,
  type Firestore,
  type Transaction,
} from 'firebase-admin/firestore';
import { loadUserSummaries } from '../auth/user-summary.js';
import { AppError } from '../errors.js';
import type {
  ProposeSwapInput,
  SwapBookSummary,
  SwapMessage,
  SwapService,
  SwapStatus,
  SwapView,
} from './types.js';

/** Crédito consumido ao propor uma troca; devolvido se a troca é cancelada ou concluída (regra do protótipo). */
export const CREDITS_PER_PROPOSAL = 1;

const MAX_LISTED_SWAPS = 100;
const MAX_MESSAGES_PER_SWAP = 500;

/**
 * Resumo do livro guardado na troca. Capas em data URL não são copiadas (estourariam o
 * limite de 1 MiB do documento); nesse caso são recuperadas do livro na leitura.
 */
function summarizeBook(snapshot: DocumentSnapshot): SwapBookSummary {
  const cover = snapshot.get('coverUrl');

  return {
    id: snapshot.id,
    title: snapshot.get('title'),
    author: snapshot.get('author'),
    coverUrl: typeof cover === 'string' && /^https?:\/\//i.test(cover) ? cover : '',
  };
}

export function createSwapRepository(firestore: Firestore): SwapService {
  const swaps = firestore.collection('swaps');
  const books = firestore.collection('books');
  const users = firestore.collection('users');

  async function toViews(docs: DocumentSnapshot[], uid: string): Promise<SwapView[]> {
    const summaries = await loadUserSummaries(
      firestore,
      docs.flatMap((doc) => doc.get('participants') as string[]),
    );

    const booksMissingCover = new Set<string>();
    for (const doc of docs) {
      for (const key of ['requestedBook', 'offeredBook']) {
        const book = doc.get(key);
        if (book?.id && !book.coverUrl) booksMissingCover.add(book.id);
      }
    }

    const coverByBookId = new Map<string, string>();
    if (booksMissingCover.size > 0) {
      const snapshots = await firestore.getAll(...[...booksMissingCover].map((id) => books.doc(id)));
      for (const snapshot of snapshots) {
        if (snapshot.exists) coverByBookId.set(snapshot.id, snapshot.get('coverUrl') ?? '');
      }
    }

    const withCover = (book: SwapBookSummary): SwapBookSummary => ({
      ...book,
      coverUrl: book?.coverUrl || (book?.id ? coverByBookId.get(book.id) : '') || '',
    });

    return docs.map((doc) => {
      const data = doc.data() ?? {};
      const status = data.status as SwapStatus;
      const otherId = data.proposerId === uid ? data.receiverId : data.proposerId;
      const other = summaries.get(otherId);
      const phoneVisible = status === 'aceita' || status === 'concluida';

      return {
        id: doc.id,
        type: data.proposerId === uid ? 'enviada' : 'recebida',
        otherUser: {
          id: otherId,
          name: other?.name ?? 'Leitor da Comunidade',
          avatar: other?.avatar ?? null,
          reputation: other?.reputation ?? 5,
          ...(phoneVisible && other?.phone ? { phone: other.phone } : {}),
        },
        requestedBook: withCover(data.requestedBook),
        offeredBook: withCover(data.offeredBook),
        status,
        meetingPoint: data.meetingPoint,
        scheduledDate: data.scheduledDate ?? null,
        messages: (data.messages ?? []).map((message: SwapMessage) => ({
          id: message.id,
          senderId: message.senderId,
          senderName: summaries.get(message.senderId)?.name ?? 'Leitor da Comunidade',
          text: message.text,
          timestamp: message.timestamp,
        })),
        ...(data.rating !== undefined ? { rating: data.rating, feedback: data.feedback ?? '' } : {}),
        createdAt: data.createdAt,
      };
    });
  }

  async function viewOne(swapId: string, uid: string): Promise<SwapView> {
    const snapshot = await swaps.doc(swapId).get();
    const [view] = await toViews([snapshot], uid);
    return view;
  }

  /** Lê a troca em transação; só participantes enxergam que ela existe. */
  async function getParticipantSwap(transaction: Transaction, uid: string, swapId: string) {
    const ref = swaps.doc(swapId);
    const snapshot = await transaction.get(ref);

    if (!snapshot.exists || !(snapshot.get('participants') as string[]).includes(uid)) {
      throw new AppError(404, 'SWAP_NOT_FOUND', 'Troca não encontrada.');
    }

    return { ref, snapshot };
  }

  function requireStatus(snapshot: DocumentSnapshot, allowed: SwapStatus[], message: string) {
    if (!allowed.includes(snapshot.get('status'))) {
      throw new AppError(409, 'INVALID_STATE', message);
    }
  }

  return {
    async list(uid) {
      const snapshot = await swaps.where('participants', 'array-contains', uid).get();
      const newestFirst = snapshot.docs
        .sort((a, b) => String(b.get('createdAt')).localeCompare(String(a.get('createdAt'))))
        .slice(0, MAX_LISTED_SWAPS);

      return toViews(newestFirst, uid);
    },

    async propose(uid, input) {
      if (input.requestedBookId === input.offeredBookId) {
        throw new AppError(400, 'INVALID_PAYLOAD', 'Escolha dois livros diferentes para a troca.');
      }

      const swapRef = swaps.doc();
      const proposerRef = users.doc(uid);
      const requestedRef = books.doc(input.requestedBookId);
      const offeredRef = books.doc(input.offeredBookId);

      await firestore.runTransaction(async (transaction) => {
        const [proposer, requested, offered] = await transaction.getAll(
          proposerRef,
          requestedRef,
          offeredRef,
        );

        if (!proposer.exists) {
          throw new AppError(409, 'PROFILE_NOT_FOUND', 'Perfil não encontrado. Entre novamente.');
        }
        if (!requested.exists || !offered.exists) {
          throw new AppError(404, 'BOOK_NOT_FOUND', 'Livro não encontrado.');
        }
        if (requested.get('ownerId') === uid) {
          throw new AppError(400, 'OWN_BOOK', 'Você não pode propor troca pelo seu próprio livro.');
        }
        if (offered.get('ownerId') !== uid) {
          throw new AppError(403, 'FORBIDDEN', 'Você só pode oferecer livros do seu próprio acervo.');
        }
        if (requested.get('status') !== 'disponivel' || offered.get('status') !== 'disponivel') {
          throw new AppError(
            409,
            'BOOK_UNAVAILABLE',
            'Um dos livros não está mais disponível para troca.',
          );
        }
        if ((proposer.get('credits') ?? 0) < CREDITS_PER_PROPOSAL) {
          throw new AppError(
            409,
            'INSUFFICIENT_CREDITS',
            'Você não possui créditos de troca suficientes. Cadastre novos livros para ganhar mais!',
          );
        }

        const now = new Date().toISOString();
        const receiverId = requested.get('ownerId') as string;
        const text = input.message?.trim();

        transaction.set(swapRef, {
          proposerId: uid,
          receiverId,
          participants: [uid, receiverId],
          requestedBook: summarizeBook(requested),
          offeredBook: summarizeBook(offered),
          status: 'pendente',
          meetingPoint: input.meetingPoint?.trim() || requested.get('location'),
          scheduledDate: null,
          messages: text
            ? [{ id: `msg-${randomUUID()}`, senderId: uid, text, timestamp: now }]
            : [],
          createdAt: now,
          updatedAt: now,
        });
        transaction.update(proposerRef, {
          credits: FieldValue.increment(-CREDITS_PER_PROPOSAL),
          updatedAt: FieldValue.serverTimestamp(),
        });
        transaction.update(requestedRef, { status: 'em_negociacao', updatedAt: now });
        transaction.update(offeredRef, { status: 'em_negociacao', updatedAt: now });
      });

      return viewOne(swapRef.id, uid);
    },

    async accept(uid, swapId) {
      await firestore.runTransaction(async (transaction) => {
        const { ref, snapshot } = await getParticipantSwap(transaction, uid, swapId);

        if (snapshot.get('receiverId') !== uid) {
          throw new AppError(403, 'FORBIDDEN', 'Apenas quem recebeu a proposta pode aceitá-la.');
        }
        requireStatus(snapshot, ['pendente'], 'Esta proposta não está mais pendente.');

        transaction.update(ref, { status: 'aceita', updatedAt: new Date().toISOString() });
      });

      return viewOne(swapId, uid);
    },

    async cancel(uid, swapId) {
      await firestore.runTransaction(async (transaction) => {
        const { ref, snapshot } = await getParticipantSwap(transaction, uid, swapId);
        requireStatus(snapshot, ['pendente', 'aceita'], 'Esta troca já foi encerrada.');

        const requestedRef = books.doc(snapshot.get('requestedBook').id);
        const offeredRef = books.doc(snapshot.get('offeredBook').id);
        const bookSnapshots = await transaction.getAll(requestedRef, offeredRef);

        const now = new Date().toISOString();
        transaction.update(ref, { status: 'recusada', updatedAt: now });

        // Libera os livros (se ainda existirem e estiverem presos a esta negociação).
        for (const book of bookSnapshots) {
          if (book.exists && book.get('status') === 'em_negociacao') {
            transaction.update(book.ref, { status: 'disponivel', updatedAt: now });
          }
        }

        // Quem propôs recebe de volta o crédito gasto, independentemente de quem cancelou.
        transaction.update(users.doc(snapshot.get('proposerId')), {
          credits: FieldValue.increment(CREDITS_PER_PROPOSAL),
          updatedAt: FieldValue.serverTimestamp(),
        });
      });

      return viewOne(swapId, uid);
    },

    async complete(uid, swapId, rating, feedback) {
      await firestore.runTransaction(async (transaction) => {
        const { ref, snapshot } = await getParticipantSwap(transaction, uid, swapId);
        requireStatus(
          snapshot,
          ['aceita'],
          'Só é possível concluir uma troca depois que a proposta for aceita.',
        );

        const proposerId = snapshot.get('proposerId') as string;
        const receiverId = snapshot.get('receiverId') as string;
        const requestedRef = books.doc(snapshot.get('requestedBook').id);
        const offeredRef = books.doc(snapshot.get('offeredBook').id);
        const bookSnapshots = await transaction.getAll(requestedRef, offeredRef);

        const now = new Date().toISOString();
        const serverNow = FieldValue.serverTimestamp();

        // O crédito gasto na proposta volta ao proponente (a troca 1:1 não gera crédito líquido);
        // ambos somam uma troca concluída e a outra parte recebe a avaliação.
        const proposerUpdate: Record<string, unknown> = {
          credits: FieldValue.increment(CREDITS_PER_PROPOSAL),
          completedSwaps: FieldValue.increment(1),
          updatedAt: serverNow,
        };
        const receiverUpdate: Record<string, unknown> = {
          completedSwaps: FieldValue.increment(1),
          updatedAt: serverNow,
        };
        const rated = uid === proposerId ? receiverUpdate : proposerUpdate;
        rated.ratingSum = FieldValue.increment(rating);
        rated.ratingCount = FieldValue.increment(1);

        transaction.update(ref, {
          status: 'concluida',
          rating,
          feedback,
          completedBy: uid,
          completedAt: now,
          updatedAt: now,
        });
        for (const book of bookSnapshots) {
          if (book.exists) transaction.update(book.ref, { status: 'trocado', updatedAt: now });
        }
        transaction.update(users.doc(proposerId), proposerUpdate);
        transaction.update(users.doc(receiverId), receiverUpdate);
      });

      return viewOne(swapId, uid);
    },

    async sendMessage(uid, swapId, text) {
      const message = { id: `msg-${randomUUID()}`, senderId: uid, text, timestamp: new Date().toISOString() };

      await firestore.runTransaction(async (transaction) => {
        const { ref, snapshot } = await getParticipantSwap(transaction, uid, swapId);
        requireStatus(
          snapshot,
          ['pendente', 'aceita', 'concluida'],
          'Esta troca foi cancelada; o chat está encerrado.',
        );

        if (((snapshot.get('messages') as unknown[]) ?? []).length >= MAX_MESSAGES_PER_SWAP) {
          throw new AppError(409, 'CHAT_FULL', 'Limite de mensagens desta conversa atingido.');
        }

        transaction.update(ref, {
          messages: FieldValue.arrayUnion(message),
          updatedAt: message.timestamp,
        });
      });

      const summaries = await loadUserSummaries(firestore, [uid]);
      return { ...message, senderName: summaries.get(uid)?.name ?? 'Leitor da Comunidade' };
    },
  };
}
