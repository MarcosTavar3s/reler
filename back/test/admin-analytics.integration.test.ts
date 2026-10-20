import { randomUUID } from 'node:crypto';
import { initializeApp } from 'firebase-admin/app';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';
import { afterAll, describe, expect, it } from 'vitest';
import { loadAdminOverview } from '../src/admin/analytics.js';

describe.skipIf(!process.env.FIRESTORE_EMULATOR_HOST)('indicadores agregados no Firestore', () => {
  const db = getFirestore(initializeApp({ projectId: 'demo-metrics-' + randomUUID().slice(0, 8) }, 'metrics-' + randomUUID()));
  const now = new Date('2026-10-20T15:00:00.000Z');
  afterAll(async () => { await db.terminate(); });

  it('retorna zeros e 14 dias vazios para uma comunidade sem dados', async () => {
    const result = await loadAdminOverview(db, now);
    expect(result).toMatchObject({ users: 0, books: 0, swaps: 0, disputes: 0,
      analytics: { credits: 0, heldCredits: 0, donations: 0 } });
    expect(result.analytics.activity).toHaveLength(14);
    expect(result.analytics.activity.every(day => day.users === 0 && day.books === 0 && day.swaps === 0)).toBe(true);
  });

  it('agrega toda a base, aceita datas ISO e Timestamp e respeita os limites de Brasília', async () => {
    const batch = db.batch();
    const records = {
      users: [
        { credits: 8, heldCredits: 2, createdAt: Timestamp.fromDate(new Date('2026-10-20T03:00:00.000Z')) },
        { credits: 4, disabled: true, createdAt: '2026-10-20T02:59:59.999Z' },
        { credits: 2, accountUpdatePending: true, createdAt: '2026-10-20T12:00:00.000Z' },
        { credits: 1 },
      ],
      books: [
        { status: 'disponivel', createdAt: '2026-10-20T03:00:00.000Z' },
        { status: 'em_negociacao', createdAt: '2026-10-19T03:00:00.000Z' },
        { status: 'pausado', createdAt: '2026-10-21T00:00:00.000Z' },
        { title: 'Legado sem status e data' },
      ],
      swaps: [
        { status: 'concluida', kind: 'doacao', createdAt: '2026-10-20T03:00:00.000Z' },
        { status: 'pendente', kind: 'troca' }, { status: 'em_disputa', kind: 'doacao' },
        { status: 'cancelada' }, { status: 'recusada' }, { status: 'expirada' },
      ],
    };
    for (const [collection, docs] of Object.entries(records)) {
      docs.forEach((doc, index) => batch.set(db.collection(collection).doc(String(index)), doc));
    }
    await batch.commit();
    const result = await loadAdminOverview(db, now);
    expect(result).toMatchObject({ users: 4, books: 4, swaps: 6, disputes: 1,
      analytics: { generatedAt: now.toISOString(), credits: 15, heldCredits: 2, blockedUsers: 1, pendingAccounts: 1, donations: 2,
        swapStatuses: { concluida: 1, pendente: 1, em_disputa: 1, aceita: 0 },
        bookStatuses: { disponivel: 1, em_negociacao: 1, pausado: 1, trocado: 0 } } });
    expect(result.analytics.activity[0]).toEqual({ date: '2026-10-07', users: 0, books: 0, swaps: 0 });
    expect(result.analytics.activity[12]).toEqual({ date: '2026-10-19', users: 1, books: 1, swaps: 0 });
    expect(result.analytics.activity[13]).toEqual({ date: '2026-10-20', users: 2, books: 1, swaps: 1 });
  });
});
