import { FieldPath, FieldValue, type Firestore, type Query, type QueryDocumentSnapshot, type DocumentSnapshot } from 'firebase-admin/firestore';
import type { AdminAccountAccess, AdminAction, AdminActionInput, AdminService, AdminUser } from './types.js';
import { AppError } from '../errors.js';
import { loadAdminOverview } from './analytics.js';
import { loadUserSummaries } from '../auth/user-summary.js';

const PAGE_SIZE = 50;

function readDocData(doc: unknown): Record<string, any> {
  if (!doc || typeof doc !== 'object') return {};
  const maybeDoc = doc as { data?: (() => Record<string, any> | undefined) | Record<string, any> };
  if (typeof maybeDoc.data === 'function') return maybeDoc.data() ?? {};
  if (maybeDoc.data && typeof maybeDoc.data === 'object') return maybeDoc.data;
  return {};
}

function readField(doc: unknown, field: string): any {
  if (doc && typeof (doc as { get?: (f: string) => any }).get === 'function') {
    const val = (doc as { get: (f: string) => any }).get(field);
    if (val !== undefined) return val;
  }
  const data = readDocData(doc);
  return field.split('.').reduce((acc, part) => acc?.[part], data);
}

async function updateDocument(
  db: Firestore,
  collectionName: string,
  docId: string,
  doc: unknown,
  patch: Record<string, unknown>,
): Promise<void> {
  const ref = (doc as { ref?: { update?: (p: Record<string, unknown>) => Promise<unknown> } })?.ref;
  if (ref && typeof ref.update === 'function') {
    await ref.update(patch);
    return;
  }
  const docRef = db.collection(collectionName).doc(docId) as unknown as {
    update?: (p: Record<string, unknown>) => Promise<unknown>;
    set?: (p: Record<string, unknown>, opts?: { merge: boolean }) => Promise<unknown>;
  };
  if (typeof docRef.update === 'function') {
    await docRef.update(patch);
  } else if (typeof docRef.set === 'function') {
    await docRef.set(patch, { merge: true });
  }
}

export async function sanitizeDisabledAccount(db: Firestore, uid: string, actorUid: string): Promise<void> {
  const now = new Date().toISOString();

  const booksCol = db.collection('books') as unknown as {
    where?: (field: string, op: string, value: unknown) => any;
  };
  if (typeof booksCol?.where === 'function') {
    let booksQuery = booksCol.where('ownerId', '==', uid);
    if (typeof booksQuery?.where === 'function') {
      booksQuery = booksQuery.where('status', '==', 'disponivel');
    }
    const booksSnap = await booksQuery.get();
    for (const bookDoc of booksSnap?.docs ?? []) {
      const ownerId = readField(bookDoc, 'ownerId') ?? uid;
      const status = readField(bookDoc, 'status') ?? 'disponivel';
      if (ownerId === uid && status === 'disponivel') {
        await updateDocument(db, 'books', bookDoc.id, bookDoc, {
          status: 'pausado',
          updatedAt: now,
        });
      }
    }
  }

  const swapsCol = db.collection('swaps') as unknown as {
    where?: (field: string, op: string, value: unknown) => { get: () => Promise<{ docs: any[] }> };
  };
  let swapDocs: any[] = [];
  if (typeof swapsCol?.where === 'function') {
    const firstSnap = await swapsCol.where('participantIds', 'array-contains', uid).get();
    swapDocs = firstSnap?.docs ?? [];
    if (swapDocs.length === 0) {
      const secondSnap = await swapsCol.where('participants', 'array-contains', uid).get();
      swapDocs = secondSnap?.docs ?? [];
    }
  }

  for (const swapDoc of swapDocs) {
    const status = readField(swapDoc, 'status');
    if (!['pendente', 'aceita', 'agendada'].includes(status)) continue;

    await updateDocument(db, 'swaps', swapDoc.id, swapDoc, {
      status: 'cancelada',
      cancelledBy: actorUid,
      updatedAt: now,
    });

    const bookIds = [
      readField(swapDoc, 'bookId') ?? readField(swapDoc, 'requestedBook')?.id,
      readField(swapDoc, 'offeredBookId') ?? readField(swapDoc, 'offeredBook')?.id,
    ].filter((id): id is string => typeof id === 'string' && id.length > 0);

    for (const bookId of bookIds) {
      const bookSnap = await db.collection('books').doc(bookId).get();
      if (!bookSnap?.exists) continue;
      const bookStatus = readField(bookSnap, 'status');
      if (bookStatus === 'em_negociacao') {
        const bookOwner = readField(bookSnap, 'ownerId');
        await updateDocument(db, 'books', bookId, bookSnap, {
          status: bookOwner === uid ? 'pausado' : 'disponivel',
          updatedAt: now,
        });
      }
    }

    const swapType =
      readField(swapDoc, 'swapType') ?? (readField(swapDoc, 'kind') === 'doacao' ? 'credits' : undefined);
    const requesterId = readField(swapDoc, 'requesterId') ?? readField(swapDoc, 'proposerId');
    if ((status === 'aceita' || status === 'agendada') && swapType === 'credits' && requesterId) {
      const requesterSnap = await db.collection('users').doc(requesterId).get();
      if (requesterSnap?.exists) {
        const currentCredits = Number(readField(requesterSnap, 'credits') ?? 0);
        const currentHeld = Number(readField(requesterSnap, 'heldCredits') ?? 0);
        await updateDocument(db, 'users', requesterId, requesterSnap, {
          credits: currentCredits + 1,
          heldCredits: Math.max(0, currentHeld - 1),
          updatedAt: now,
        });
      }
    }
  }
}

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
        if (input.disabled === true) {
          await sanitizeDisabledAccount(db, uid, adminId);
        }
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

export class FirestoreAdminRepository {
  constructor(
    private readonly db: Firestore,
    private readonly auth?: {
      updateUser?: (uid: string, props: { disabled: boolean }) => Promise<unknown>;
      revokeRefreshTokens?: (uid: string) => Promise<unknown>;
      setDisabled?: (uid: string, disabled: boolean) => Promise<void>;
      exists?: (uid: string) => Promise<void>;
    },
  ) {}

  async setAccountDisabled(uid: string, disabled: boolean, actorUid?: string): Promise<void>;
  async setAccountDisabled(
    adminId: string,
    uid: string,
    input: AdminActionInput & { disabled: boolean },
  ): Promise<AdminUser>;
  async setAccountDisabled(
    uidOrAdminId: string,
    disabledOrUid: boolean | string,
    actorUidOrInput?: string | (AdminActionInput & { disabled: boolean }),
  ): Promise<AdminUser | void> {
    if (typeof disabledOrUid === 'string' && actorUidOrInput && typeof actorUidOrInput === 'object') {
      const service = createAdminRepository(this.db, {
        exists: async (id) => {
          if (this.auth?.exists) await this.auth.exists(id);
        },
        setDisabled: async (id, isDisabled) => {
          if (this.auth?.setDisabled) await this.auth.setDisabled(id, isDisabled);
          else if (this.auth?.updateUser) {
            await this.auth.updateUser(id, { disabled: isDisabled });
            if (isDisabled && this.auth.revokeRefreshTokens) await this.auth.revokeRefreshTokens(id);
          }
        },
      });
      return service.setAccountDisabled(uidOrAdminId, disabledOrUid, actorUidOrInput);
    }

    const uid = uidOrAdminId;
    const disabled = Boolean(disabledOrUid);
    const actorUid = typeof actorUidOrInput === 'string' ? actorUidOrInput : 'admin';
    const now = new Date().toISOString();

    if (this.auth?.setDisabled) {
      await this.auth.setDisabled(uid, disabled);
    } else if (this.auth?.updateUser) {
      await this.auth.updateUser(uid, { disabled });
      if (disabled && this.auth.revokeRefreshTokens) {
        await this.auth.revokeRefreshTokens(uid);
      }
    }

    await updateDocument(this.db, 'users', uid, null, {
      disabled,
      updatedAt: now,
    });

    if (disabled) {
      await sanitizeDisabledAccount(this.db, uid, actorUid);
    }
  }
}
