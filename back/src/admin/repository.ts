import { FieldPath, FieldValue, type Firestore, type Query, type QueryDocumentSnapshot, type DocumentSnapshot } from 'firebase-admin/firestore';
import type { AdminAccountAccess, AdminAction, AdminService, AdminUser } from './types.js';
import { AppError } from '../errors.js';
import { loadAdminOverview } from './analytics.js';
import { loadUserSummaries } from '../auth/user-summary.js';

const PAGE_SIZE = 50;

async function page<T>(query: Query, cursor: string | undefined, map: (doc: QueryDocumentSnapshot) => T) {
  let ordered = query.orderBy(FieldPath.documentId());
  if (cursor) ordered = ordered.startAfter(cursor);
  const snapshot = await ordered.limit(PAGE_SIZE + 1).get();
  const docs = snapshot.docs.slice(0, PAGE_SIZE);
  return {
    items: docs.map(map),
    nextCursor: snapshot.size > PAGE_SIZE ? docs[docs.length - 1].id : null,
  };
}

function adminUser(doc: DocumentSnapshot): AdminUser {
  return {
    uid: doc.id, displayName: doc.get('displayName') ?? null, email: doc.get('email') ?? null,
    credits: doc.get('credits') ?? 0, heldCredits: doc.get('heldCredits') ?? 0,
    completedSwaps: doc.get('completedSwaps') ?? 0, disabled: doc.get('disabled') === true,
    accountUpdatePending: doc.get('accountUpdatePending') === true,
  };
}

export function createAdminRepository(db: Firestore, accounts?: AdminAccountAccess): AdminService {
  return {
    overview() {
      return loadAdminOverview(db);
    },
    users(cursor) {
      return page(db.collection('users'), cursor, adminUser);
    },
    async incidents(cursor) {
      const result = await page(db.collection('swaps').where('status', '==', 'em_disputa'), cursor, doc => ({
        id: doc.id, kind: doc.get('kind') ?? 'troca',
        requestedBookTitle: doc.get('requestedBook')?.title ?? 'Livro indisponível',
        participants: (doc.get('participants') ?? []) as string[], reason: doc.get('incident')?.reason ?? '',
        openedBy: doc.get('incident')?.openedBy ?? null, openedAt: doc.get('incident')?.openedAt ?? null,
        source: doc.get('incident')?.source ?? 'troca',
      }));
      const users = await loadUserSummaries(db, result.items.flatMap(incident => [
        ...incident.participants, ...(incident.openedBy ? [incident.openedBy] : []),
      ]));
      return { ...result, items: result.items.map(incident => ({
        ...incident,
        participantNames: incident.participants.map(uid => users.get(uid)?.name ?? 'Usuário indisponível'),
        openedByName: incident.openedBy ? users.get(incident.openedBy)?.name ?? 'Usuário indisponível' : null,
      })) };
    },
    async adjustCredits(adminId, uid, input) {
      const ref = db.collection('users').doc(uid);
      const actionRef = ref.collection('adminActions').doc(input.requestId);
      return db.runTransaction(async tx => {
        const [user, previous] = await tx.getAll(ref, actionRef);
        if (!user.exists) throw new AppError(404, 'USER_NOT_FOUND', 'Usuário não encontrado.');
        if (previous.exists) {
          if (previous.get('type') !== 'credits' || previous.get('adminId') !== adminId || previous.get('amount') !== input.amount || previous.get('reason') !== input.reason) {
            throw new AppError(409, 'REQUEST_CONFLICT', 'Esta identificação já foi usada em outra ação.');
          }
          return adminUser(user);
        }
        const current = user.get('credits') ?? 0, held = user.get('heldCredits') ?? 0;
        if (!Number.isSafeInteger(current) || !Number.isSafeInteger(held) || current < 0 || held < 0 || held > current) {
          throw new AppError(409, 'CREDIT_INTEGRITY', 'O saldo desta conta precisa de revisão antes de um ajuste.');
        }
        const credits = current + input.amount;
        if (!Number.isSafeInteger(credits) || credits < held) {
          throw new AppError(409, 'INSUFFICIENT_AVAILABLE_CREDITS', 'A retirada não pode superar os créditos disponíveis nem usar créditos reservados.');
        }
        const createdAt = new Date().toISOString();
        const action = { ...input, adminId, type: 'credits', status: 'completed', previousCredits: current, credits, createdAt };
        tx.update(ref, { credits, updatedAt: FieldValue.serverTimestamp() });
        tx.create(actionRef, action);
        tx.create(ref.collection('creditTransactions').doc('admin-' + input.requestId), {
          event: 'admin_adjustment', amount: input.amount, reason: input.reason, adminId, createdAt,
        });
        return { ...adminUser(user), credits };
      });
    },
    async setAccountDisabled(adminId, uid, input) {
      if (adminId === uid) throw new AppError(403, 'SELF_ACCOUNT_CHANGE', 'Você não pode bloquear sua própria conta.');
      if (!accounts) throw new AppError(501, 'ACCOUNT_MANAGEMENT_UNAVAILABLE', 'Gestão de contas não configurada.');
      const ref = db.collection('users').doc(uid);
      const actionRef = ref.collection('adminActions').doc(input.requestId);
      // Verifica a existência no Auth antes de alterar o perfil (perfis de seed podem não ter login).
      await accounts.exists(uid);
      const completed = await db.runTransaction(async tx => {
        const [user, previous] = await tx.getAll(ref, actionRef);
        if (!user.exists) throw new AppError(404, 'USER_NOT_FOUND', 'Usuário não encontrado.');
        if (previous.exists) {
          if (previous.get('type') !== 'account' || previous.get('adminId') !== adminId || previous.get('disabled') !== input.disabled || previous.get('reason') !== input.reason) {
            throw new AppError(409, 'REQUEST_CONFLICT', 'Esta identificação já foi usada em outra ação.');
          }
          return previous.get('status') === 'completed';
        }
        if (user.get('accountUpdatePending') === true) {
          throw new AppError(409, 'ACCOUNT_UPDATE_PENDING', 'Há uma alteração de conta pendente. Conclua a tentativa anterior.');
        }
        tx.update(ref, { disabled: input.disabled, accountUpdatePending: true, updatedAt: FieldValue.serverTimestamp() });
        tx.create(actionRef, { ...input, adminId, type: 'account', status: 'pending', createdAt: new Date().toISOString() });
        return false;
      });
      if (!completed) {
        try {
          await accounts.setDisabled(uid, input.disabled);
        } catch {
          throw new AppError(503, 'ACCOUNT_SYNC_PENDING', 'A alteração foi registrada, mas a sincronização do login falhou. Tente novamente para concluir a mesma ação.');
        }
        const batch = db.batch();
        batch.update(ref, { accountUpdatePending: false, updatedAt: FieldValue.serverTimestamp() });
        batch.update(actionRef, { status: 'completed', completedAt: new Date().toISOString() });
        await batch.commit();
      }
      return adminUser(await ref.get());
    },
    async history(uid, cursor) {
      const ref = db.collection('users').doc(uid);
      if (!(await ref.get()).exists) throw new AppError(404, 'USER_NOT_FOUND', 'Usuário não encontrado.');
      let query = ref.collection('adminActions').orderBy('createdAt', 'desc').orderBy(FieldPath.documentId(), 'desc');
      if (cursor) {
        const last = await ref.collection('adminActions').doc(cursor).get();
        if (!last.exists) throw new AppError(400, 'INVALID_CURSOR', 'Página de histórico inválida.');
        query = query.startAfter(last);
      }
      const snapshot = await query.limit(PAGE_SIZE + 1).get();
      const docs = snapshot.docs.slice(0, PAGE_SIZE);
      const users = await loadUserSummaries(db, docs.map(doc => doc.get('adminId')));
      return { items: docs.map(doc => ({
        id: doc.id, ...doc.data(), adminName: users.get(doc.get('adminId'))?.name ?? 'Administrador indisponível',
      }) as AdminAction), nextCursor: snapshot.size > PAGE_SIZE ? docs[docs.length - 1].id : null };
    },
  };
}
