import { AggregateField, Timestamp, type Firestore, type Query } from 'firebase-admin/firestore';
import type { AdminOverview } from './types.js';

const SWAP_STATUSES = ['pendente', 'aceita', 'agendada', 'aguardando_confirmacao', 'concluida', 'recusada', 'cancelada', 'expirada', 'em_disputa'];
const BOOK_STATUSES = ['disponivel', 'em_negociacao', 'trocado', 'pausado'];
const count = async (query: Query) => (await query.count().get()).data().count;
const sum = async (query: Query, field: string) => (await query.aggregate({ total: AggregateField.sum(field) }).get()).data().total;

// São Paulo usa UTC-3. Os limites diários não dependem do fuso do servidor.
export function activityDays(now: Date) {
  const local = new Date(now.getTime() - 3 * 60 * 60 * 1000);
  return Array.from({ length: 14 }, (_, index) => {
    const start = new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() - 13 + index, 3));
    const end = new Date(Math.min(start.getTime() + 24 * 60 * 60 * 1000, now.getTime()));
    return { date: start.toISOString().slice(0, 10), start, end };
  });
}

export async function loadAdminOverview(db: Firestore, now = new Date()): Promise<AdminOverview> {
  const users = db.collection('users'), books = db.collection('books'), swaps = db.collection('swaps');
  const statusCounts = async (query: Query, statuses: string[]) => Object.fromEntries(await Promise.all(
    statuses.map(async status => [status, await count(query.where('status', '==', status))]),
  ));
  const during = (query: Query, start: string | Timestamp, end: string | Timestamp) =>
    count(query.where('createdAt', '>=', start).where('createdAt', '<', end));
  const [userCount, bookCount, swapCount, swapStatuses, bookStatuses, donations, blockedUsers, pendingAccounts, credits, heldCredits, activity] = await Promise.all([
    count(users), count(books), count(swaps), statusCounts(swaps, SWAP_STATUSES), statusCounts(books, BOOK_STATUSES),
    count(swaps.where('kind', '==', 'doacao')), count(users.where('disabled', '==', true)),
    count(users.where('accountUpdatePending', '==', true)), sum(users, 'credits'), sum(users, 'heldCredits'),
    Promise.all(activityDays(now).map(async ({ date, start, end }) => {
      // Perfis antigos/seeds usam ISO; os perfis atuais usam Timestamp do Firestore.
      const [timestampUsers, isoUsers, newBooks, newSwaps] = await Promise.all([
        during(users, Timestamp.fromDate(start), Timestamp.fromDate(end)), during(users, start.toISOString(), end.toISOString()),
        during(books, start.toISOString(), end.toISOString()), during(swaps, start.toISOString(), end.toISOString()),
      ]);
      return { date, users: timestampUsers + isoUsers, books: newBooks, swaps: newSwaps };
    })),
  ]);
  return {
    users: userCount, books: bookCount, swaps: swapCount, disputes: swapStatuses.em_disputa,
    analytics: {
      generatedAt: now.toISOString(), swapStatuses, bookStatuses, donations,
      blockedUsers, pendingAccounts, credits, heldCredits, activity,
    },
  };
}
