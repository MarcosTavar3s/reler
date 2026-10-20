import { createHash, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import { FieldValue, type DocumentSnapshot, type Firestore, type Transaction } from 'firebase-admin/firestore';
import { loadUserSummaries } from '../auth/user-summary.js';
import { AppError } from '../errors.js';
import type { ProposeSwapInput, SwapBookSummary, SwapMessage, SwapService, SwapStatus, SwapView } from './types.js';

export class DomainError extends AppError {
  constructor(statusCode: number, messageOrCode: string, maybeMessage?: string) {
    super(
      statusCode,
      maybeMessage ? messageOrCode : statusCode === 429 ? 'RATE_LIMIT' : 'DOMAIN_ERROR',
      maybeMessage ?? messageOrCode,
    );
    this.name = 'DomainError';
  }
}

const ACTIVE: SwapStatus[] = ['pendente', 'aceita', 'agendada', 'aguardando_confirmacao', 'em_disputa'];
const hash = (value: string) => createHash('sha256').update(value).digest('hex');
const now = () => new Date().toISOString();
const fail = (code: string, message: string, status = 409): never => { throw new AppError(status, code, message); };
function summarizeBook(doc: DocumentSnapshot): SwapBookSummary {
  const cover = doc.get('coverUrl');
  return { id: doc.id, title: doc.get('title'), author: doc.get('author'),
    coverUrl: typeof cover === 'string' && /^https?:\/\//i.test(cover) ? cover : '' };
}

async function assertPendingProposalLimit(firestore: Firestore, requesterUid: string): Promise<void> {
  const swapsCollection = firestore.collection('swaps') as unknown as {
    where?: (field: string, op: string, value: unknown) => { get: () => Promise<{ docs: any[] }> };
  };
  if (typeof swapsCollection?.where !== 'function') return;

  let docs = (await swapsCollection.where('participantIds', 'array-contains', requesterUid).get())?.docs ?? [];
  if (docs.length === 0) {
    docs = (await swapsCollection.where('participants', 'array-contains', requesterUid).get())?.docs ?? [];
  }

  const currentTime = now();
  const pendingAsRequester = docs.filter((doc) => {
    const data = typeof doc?.data === 'function' ? doc.data() : doc?.data ?? {};
    const getVal = (field: string) => (typeof doc?.get === 'function' ? doc.get(field) : undefined) ?? data?.[field];
    const reqId = getVal('requesterId') ?? getVal('proposerId');
    const status = getVal('status');
    const expiresAt = getVal('expiresAt');
    if (typeof expiresAt === 'string' && expiresAt <= currentTime) return false;
    return reqId === requesterUid && status === 'pendente';
  });

  if (pendingAsRequester.length >= 10) {
    throw new DomainError(
      429,
      'Você atingiu o limite de 10 propostas pendentes simultâneas. Aguarde resposta ou cancele uma solicitação antes de enviar outra.',
    );
  }
}

export function createSwapRepository(firestore: Firestore, options: { proposalTtlHours?: number; tokenTtlSeconds?: number } = {}): SwapService {
  const swaps = firestore.collection('swaps');
  const books = firestore.collection('books');
  const users = firestore.collection('users');
  const requireState = (doc: DocumentSnapshot, allowed: SwapStatus[]) => {
    if (!allowed.includes(doc.get('status'))) fail('INVALID_STATE', 'Esta ação não está disponível no estado atual da troca.');
  };
  const requireModern = (doc: DocumentSnapshot) => {
    if (doc.get('schemaVersion') !== 2) fail('LEGACY_SWAP', 'Esta troca antiga precisa ser reconciliada pelo administrador antes de continuar.');
  };
  async function participant(tx: Transaction, uid: string, id: string) {
    const doc = await tx.get(swaps.doc(id));
    if (!doc.exists || !(doc.get('participants') ?? []).includes(uid)) fail('SWAP_NOT_FOUND', 'Troca não encontrada.', 404);
    return doc;
  }
  async function bookPair(tx: Transaction, doc: DocumentSnapshot) {
    return tx.getAll(books.doc(doc.get('requestedBook').id), ...(doc.get('offeredBook')?.id ? [books.doc(doc.get('offeredBook').id)] : []));
  }
  function validatePair(pair: DocumentSnapshot[], doc: DocumentSnapshot, reserved: boolean) {
    const owners = [doc.get('receiverId'), doc.get('proposerId')];
    pair.forEach((book, i) => {
      if (!book.exists || book.get('ownerId') !== owners[i]
        || (reserved ? book.get('reservedBySwapId') !== doc.id || book.get('status') !== 'em_negociacao'
          : book.get('status') !== 'disponivel' || Boolean(book.get('reservedBySwapId')))) {
        fail('BOOK_UNAVAILABLE', 'Um dos livros não está mais disponível para esta troca.');
      }
    });
  }
  // Eventos e avisos são gravados junto com a transição, nunca pelo cliente.
  function event(tx: Transaction, doc: DocumentSnapshot, text: string, actor: string, at: string) {
    const id = 'event-' + ((doc.get('version') ?? 0) + 1);
    tx.set(doc.ref.collection('messages').doc(id), { senderId: 'system', kind: 'system', text, timestamp: at });
    for (const uid of doc.get('participants') as string[]) {
      if (uid !== actor) tx.set(users.doc(uid).collection('notifications').doc(doc.id + '-' + id),
        { swapId: doc.id, text, createdAt: at, read: false });
    }
  }
  function transition(tx: Transaction, doc: DocumentSnapshot, patch: Record<string, unknown>, text: string, actor: string) {
    const at = now();
    tx.update(doc.ref, { ...patch, version: (doc.get('version') ?? 0) + 1, updatedAt: at });
    event(tx, doc, text, actor, at);
  }
  function isDonation(doc: DocumentSnapshot) { return doc.get('kind') === 'doacao'; }
  function ledger(tx: Transaction, uid: string, id: string, event: string, amount: number) {
    tx.set(users.doc(uid).collection('creditTransactions').doc(id + '-' + event),
      { swapId: id, event, amount, createdAt: now() });
  }
  function releaseCredit(tx: Transaction, doc: DocumentSnapshot) {
    if (isDonation(doc)) {
      tx.update(users.doc(doc.get('proposerId')), { heldCredits: FieldValue.increment(-1), updatedAt: FieldValue.serverTimestamp() });
      ledger(tx, doc.get('proposerId'), doc.id, 'release', 0);
    }
  }
  function release(tx: Transaction, pair: DocumentSnapshot[], id: string) {
    for (const book of pair) {
      if (book.exists && book.get('reservedBySwapId') === id) tx.update(book.ref,
        { reservedBySwapId: FieldValue.delete(), status: 'disponivel', updatedAt: now() });
    }
  }
  async function view(docs: DocumentSnapshot[], uid: string): Promise<SwapView[]> {
    const summaries = await loadUserSummaries(firestore, docs.flatMap(d => d.get('participants') ?? []));
    const missing = [...new Set(docs.flatMap(d => ['requestedBook', 'offeredBook'].map(k => d.get(k))
      .filter(b => b?.id && !b.coverUrl).map(b => b.id as string)))];
    const covers = missing.length ? await firestore.getAll(...missing.map(id => books.doc(id))) : [];
    const coverMap = new Map(covers.map(d => [d.id, d.get('coverUrl') ?? '']));
    const withCover = (b: SwapBookSummary | null) => b ? ({ ...b, coverUrl: b.coverUrl || coverMap.get(b.id) || '' }) : null;
    return docs.map(d => {
      const data = d.data()!;
      const otherId = data.proposerId === uid ? data.receiverId : data.proposerId;
      const other = summaries.get(otherId);
      const phoneVisible = ['aceita', 'agendada', 'aguardando_confirmacao', 'concluida', 'em_disputa'].includes(data.status);
      return { id: d.id, type: data.proposerId === uid ? 'enviada' : 'recebida',
        otherUser: { id: otherId, name: other?.name ?? 'Leitor da Comunidade', avatar: other?.avatar ?? null,
          reputation: other?.reputation ?? 5, ratingCount: other?.ratingCount ?? 0, ...(phoneVisible && other?.phone ? { phone: other.phone } : {}) },
        kind: data.kind ?? 'troca', requestedBook: withCover(data.requestedBook)!, offeredBook: withCover(data.offeredBook),
        status: data.status, meetingPoint: data.meetingPoint ?? '', scheduledDate: data.meeting?.scheduledAt ?? null,
        meeting: data.meeting ?? null, version: data.version ?? 0, legacy: data.schemaVersion !== 2,
        confirmedBy: Object.keys(data.confirmations ?? {}), myReview: data.reviews?.[uid] ?? null,
        unread: Boolean(data.lastMessageAt && data.lastMessageSender !== uid && data.lastMessageAt > (data.readAt?.[uid] ?? '')),
        incident: data.incident ?? null, completedAt: data.completedAt ?? null, createdAt: data.createdAt,
        messages: (data.messages ?? []).map((m: SwapMessage) => ({ ...m,
          senderName: summaries.get(m.senderId)?.name ?? 'Leitor da Comunidade' })),
      };
    });
  }
  async function get(uid: string, id: string): Promise<SwapView> {
    const doc = await swaps.doc(id).get();
    if (!doc.exists || !(doc.get('participants') ?? []).includes(uid)) fail('SWAP_NOT_FOUND', 'Troca não encontrada.', 404);
    return (await view([doc], uid))[0];
  }
  async function close(uid: string, id: string, reject: boolean) {
    await firestore.runTransaction(async tx => {
      const doc = await participant(tx, uid, id);
      requireModern(doc);
      const status = reject ? 'recusada' : 'cancelada';
      if (doc.get('status') === status && doc.get('closedBy') === uid) return;
      if (reject && doc.get('receiverId') !== uid) fail('FORBIDDEN', 'Somente o destinatário pode recusar.', 403);
      requireState(doc, reject ? ['pendente'] : ['pendente', 'aceita', 'agendada']);
      if (Object.keys(doc.get('confirmations') ?? {}).length) fail('INVALID_STATE', 'Há entrega confirmada. Relate um problema para análise.');
      const pair = await bookPair(tx, doc);
      release(tx, pair, id);
      releaseCredit(tx, doc);
      transition(tx, doc, { status, closedBy: uid, closedAt: now() }, reject ? 'Proposta recusada.' : 'Troca cancelada.', uid);
    });
    return get(uid, id);
  }
  return {
    get,
    async list(uid, cursor) {
      let page = swaps.where('participants', 'array-contains', uid).orderBy('createdAt', 'desc').orderBy('__name__', 'desc').limit(50);
      if (cursor) {
        const last = await swaps.doc(cursor).get();
        if (!last.exists || !(last.get('participants') ?? []).includes(uid)) fail('INVALID_CURSOR', 'Página de trocas inválida.', 400);
        page = page.startAfter(last);
      }
      const snapshot = await page.get();
      // Expiração oportunista não libera reservas nem entrega parcialmente confirmada.
      for (const doc of snapshot.docs) {
        if (doc.get('schemaVersion') === 2 && doc.get('status') === 'pendente' && doc.get('expiresAt') <= now()) {
          await firestore.runTransaction(async tx => {
            const fresh = await tx.get(doc.ref);
            if (fresh.get('status') === 'pendente' && fresh.get('expiresAt') <= now()) {
              releaseCredit(tx, fresh);
              transition(tx, fresh, { status: 'expirada', closedAt: now() }, 'Proposta expirada.', 'system');
            }
          });
        }
      }
      const fresh = await page.get();
      return view(fresh.docs, uid);
    },
    async propose(uid, input) {
      const donation = input.kind === 'doacao';
      if (!donation && !input.offeredBookId) fail('INVALID_PAYLOAD', 'Escolha um livro para oferecer.', 400);
      if (donation && input.offeredBookId) fail('INVALID_PAYLOAD', 'Doação não inclui contrapartida.', 400);
      if (input.requestedBookId === input.offeredBookId) fail('INVALID_PAYLOAD', 'Escolha livros diferentes.', 400);
      await assertPendingProposalLimit(firestore, uid);
      const ref = swaps.doc(input.requestId ?? randomUUID());
      const lock = firestore.collection('swapRequests').doc(hash(uid + ':' + input.requestedBookId + ':' + (input.offeredBookId ?? 'doacao')));
      await firestore.runTransaction(async tx => {
        const [existing, user, requested, offered, lockDoc] = await tx.getAll(ref, users.doc(uid),
          books.doc(input.requestedBookId), input.offeredBookId ? books.doc(input.offeredBookId) : users.doc(uid), lock);
        if (existing.exists) {
          if (existing.get('proposerId') === uid && existing.get('requestedBook').id === input.requestedBookId
            && existing.get('offeredBook')?.id === input.offeredBookId) return;
          fail('REQUEST_CONFLICT', 'Identificador de proposta já utilizado.');
        }
        if (lockDoc.exists) {
          const previous = await tx.get(swaps.doc(lockDoc.get('swapId')));
          if (previous.exists && ACTIVE.includes(previous.get('status')) && !(previous.get('status') === 'pendente' && previous.get('expiresAt') <= now()))
            fail('DUPLICATE_PROPOSAL', 'Você já tem uma proposta aberta para estes livros.');
        }
        if (!user.exists) fail('PROFILE_NOT_FOUND', 'Entre novamente para carregar seu perfil.');
        if (!requested.exists || (!donation && !offered.exists)) fail('BOOK_NOT_FOUND', 'Livro não encontrado.', 404);
        const preference = requested.get('exchangePreference') ?? 'ambos';
        if (preference !== 'ambos' && preference !== (donation ? 'doacao' : 'troca')) fail('MODE_NOT_ALLOWED', 'O dono não disponibilizou este exemplar nesta modalidade.');
        if (requested.get('ownerId') === uid) fail('OWN_BOOK', 'Você não pode pedir seu próprio livro.', 400);
        if (!donation && offered.get('ownerId') !== uid) fail('FORBIDDEN', 'Ofereça um livro do seu próprio acervo.', 403);
        if ((donation ? [requested] : [requested, offered]).some(b => b.get('status') !== 'disponivel' || b.get('reservedBySwapId')))
          fail('BOOK_UNAVAILABLE', 'Um dos livros não está disponível.');
        if (donation && (user.get('credits') ?? 0) - (user.get('heldCredits') ?? 0) < 1)
          fail('INSUFFICIENT_CREDITS', 'Você precisa de um crédito disponível para receber uma doação.');
        const at = now();
        const receiverId = requested.get('ownerId');
        tx.set(ref, { schemaVersion: 2, proposerId: uid, receiverId, participants: [uid, receiverId],
          kind: donation ? 'doacao' : 'troca', requestedBook: summarizeBook(requested), offeredBook: donation ? null : summarizeBook(offered), status: 'pendente',
          meetingPoint: input.meetingPoint?.trim() || requested.get('location'), meeting: null,
          confirmations: {}, reviews: {}, readAt: {}, version: 0, createdAt: at, updatedAt: at,
          expiresAt: new Date(Date.now() + (options.proposalTtlHours ?? 72) * 3600_000).toISOString(),
          ...(input.message?.trim() ? { lastMessageAt: at, lastMessageSender: uid } : {}) });
        tx.set(lock, { swapId: ref.id });
        if (donation) {
          tx.update(users.doc(uid), { heldCredits: FieldValue.increment(1), updatedAt: FieldValue.serverTimestamp() });
          ledger(tx, uid, ref.id, 'hold', 0);
        }
        if (input.message?.trim()) tx.set(ref.collection('messages').doc('initial'),
          { senderId: uid, kind: 'text', text: input.message.trim(), timestamp: at });
        tx.set(users.doc(receiverId).collection('notifications').doc(ref.id + '-proposal'),
          { swapId: ref.id, text: donation ? 'Novo pedido de doação.' : 'Nova proposta de troca.', createdAt: at, read: false });
      });
      return get(uid, ref.id);
    },
    async accept(uid, id) {
      await firestore.runTransaction(async tx => {
        const doc = await participant(tx, uid, id);
        requireModern(doc);
        if (doc.get('receiverId') !== uid) fail('FORBIDDEN', 'Apenas o destinatário pode aceitar.', 403);
        if (['aceita', 'agendada', 'aguardando_confirmacao', 'concluida'].includes(doc.get('status'))) return;
        requireState(doc, ['pendente']);
        if (doc.get('expiresAt') <= now()) fail('PROPOSAL_EXPIRED', 'Esta proposta expirou.');
        const pair = await bookPair(tx, doc);
        validatePair(pair, doc, false);
        const preference = pair[0].get('exchangePreference') ?? 'ambos';
        if (preference !== 'ambos' && preference !== (isDonation(doc) ? 'doacao' : 'troca')) fail('MODE_NOT_ALLOWED', 'A modalidade do anúncio mudou.');
        const ids = pair.map(b => b.id);
        const conflicts = await Promise.all(['requestedBook.id', 'offeredBook.id'].map(key =>
          tx.get(swaps.where(key, 'in', ids).where('status', '==', 'pendente').limit(50))));
        for (const book of pair) tx.update(book.ref, { status: 'em_negociacao', reservedBySwapId: id, updatedAt: now() });
        const others = new Map(conflicts.flatMap(q => q.docs).filter(d => d.id !== id).map(d => [d.id, d]));
        for (const other of others.values()) {
          if (other.get('schemaVersion') === 2) {
            releaseCredit(tx, other);
            tx.update(other.ref, { status: 'cancelada', closedReason: 'Um dos livros foi reservado em outra negociação.', closedAt: now(), updatedAt: now() });
          }
        }
        transition(tx, doc, { status: 'aceita', acceptedAt: now() }, 'Proposta aceita. Combine o encontro.', uid);
      });
      return get(uid, id);
    },
    cancel: (uid, id) => close(uid, id, false),
    reject: (uid, id) => close(uid, id, true),
    async meeting(uid, id, input) {
      if (Date.parse(input.scheduledAt) <= Date.now()) fail('INVALID_DATE', 'Escolha uma data futura.', 400);
      try { new Intl.DateTimeFormat('pt-BR', { timeZone: input.timeZone }).format(); }
      catch { fail('INVALID_TIMEZONE', 'Fuso horário inválido.', 400); }
      await firestore.runTransaction(async tx => {
        const doc = await participant(tx, uid, id);
        requireModern(doc); requireState(doc, ['aceita', 'agendada']);
        if (doc.get('version') !== input.version) fail('VERSION_CONFLICT', 'A troca mudou. Atualize antes de reagendar.');
        transition(tx, doc, { status: 'aceita', meetingPoint: input.meetingPoint,
          meeting: { version: (doc.get('meeting')?.version ?? 0) + 1, proposedBy: uid,
            scheduledAt: new Date(input.scheduledAt).toISOString(), timeZone: input.timeZone,
            meetingPoint: input.meetingPoint, confirmedBy: [uid] } }, 'Novo encontro proposto. Aguardando concordância.', uid);
      });
      return get(uid, id);
    },
    async acceptMeeting(uid, id, version) {
      await firestore.runTransaction(async tx => {
        const doc = await participant(tx, uid, id);
        requireModern(doc); requireState(doc, ['aceita', 'agendada']);
        const meeting = doc.get('meeting');
        if (!meeting || meeting.version !== version) fail('VERSION_CONFLICT', 'O encontro mudou. Confira a nova proposta.');
        if (meeting.proposedBy === uid) fail('FORBIDDEN', 'Aguarde a confirmação do outro leitor.', 403);
        if (doc.get('status') === 'agendada') return;
        if (Date.parse(meeting.scheduledAt) <= Date.now()) fail('INVALID_DATE', 'Esse horário já passou. Reagende.');
        transition(tx, doc, { status: 'agendada', meeting: { ...meeting, confirmedBy: doc.get('participants') } }, 'Encontro confirmado pelos dois leitores.', uid);
      });
      return get(uid, id);
    },
    async token(uid, id) {
      const code = randomBytes(5).toString('hex').toUpperCase();
      const expiresAt = new Date(Date.now() + (options.tokenTtlSeconds ?? 300) * 1000).toISOString();
      await firestore.runTransaction(async tx => {
        const doc = await participant(tx, uid, id);
        requireModern(doc); requireState(doc, ['agendada', 'aguardando_confirmacao']);
        const other = (doc.get('participants') as string[]).find(p => p !== uid)!;
        if (doc.get('confirmations')?.[other]) fail('ALREADY_CONFIRMED', 'O outro leitor já confirmou o recebimento.');
        const ref = doc.ref.collection('deliveryTokens').doc(uid);
        const previous = await tx.get(ref);
        if (previous.exists && Date.now() - Date.parse(previous.get('generatedAt')) < 10_000)
          fail('RATE_LIMIT', 'Aguarde dez segundos antes de gerar outro código.', 429);
        tx.set(ref, { hash: hash(code), expiresAt, generatedAt: now(), attempts: 0,
          meetingVersion: doc.get('meeting').version, consumedBy: null });
      });
      return { code, expiresAt };
    },
    async confirm(uid, id, code) {
      const normalized = code.replace(/\s/g, '').toUpperCase();
      const error = await firestore.runTransaction(async tx => {
        const doc = await participant(tx, uid, id);
        requireModern(doc);
        const other = (doc.get('participants') as string[]).find(p => p !== uid)!;
        const token = await tx.get(doc.ref.collection('deliveryTokens').doc(other));
        const storedHash = token.get('hash');
        const matches = token.exists && typeof storedHash === 'string' && storedHash.length === 64
          && timingSafeEqual(Buffer.from(hash(normalized)), Buffer.from(storedHash));
        const confirmations = doc.get('confirmations') ?? {};
        if (confirmations[uid] && token.get('consumedBy') === uid && matches) return null;
        requireState(doc, ['agendada', 'aguardando_confirmacao']);
        if (!token.exists || token.get('expiresAt') <= now() || token.get('meetingVersion') !== doc.get('meeting').version)
          return 'Código expirado ou indisponível. Peça ao outro leitor um novo código.';
        if (token.get('attempts') >= 5) return 'Limite de tentativas atingido. Peça um novo código.';
        if (!matches || token.get('consumedBy')) {
          tx.update(token.ref, { attempts: FieldValue.increment(1) });
          return 'Código inválido. Use o código exibido pelo outro leitor.';
        }
        const pair = await bookPair(tx, doc);
        validatePair(pair, doc, true);
        const profiles = await tx.getAll(users.doc(doc.get('proposerId')), users.doc(doc.get('receiverId')));
        if (profiles.some(p => !p.exists)) fail('PROFILE_NOT_FOUND', 'Um dos perfis precisa ser recuperado antes da conclusão.');
        const at = now();
        const next = { ...confirmations, [uid]: at };
        tx.update(token.ref, { consumedBy: uid, consumedAt: at });
        const completed = Object.keys(next).length === 2;
        if (completed) {
          pair.forEach((book, i) => tx.update(book.ref, { ownerId: i === 0 ? doc.get('proposerId') : doc.get('receiverId'),
            status: 'pausado', reservedBySwapId: FieldValue.delete(), lastSwapId: id, updatedAt: at }));
          for (const profile of profiles) tx.update(profile.ref, { [isDonation(doc) ? 'completedDonations' : 'completedSwaps']: FieldValue.increment(1), updatedAt: FieldValue.serverTimestamp() });
          if (isDonation(doc)) {
            const recipient = profiles[0];
            if ((recipient.get('credits') ?? 0) < 1 || (recipient.get('heldCredits') ?? 0) < 1) fail('CREDIT_INTEGRITY', 'Reserva de crédito inconsistente. Solicite análise.');
            tx.update(recipient.ref, { credits: FieldValue.increment(-1), heldCredits: FieldValue.increment(-1) });
            tx.update(profiles[1].ref, { credits: FieldValue.increment(1) });
            ledger(tx, recipient.id, id, 'received', -1);
            ledger(tx, profiles[1].id, id, 'donated', 1);
          }
        }
        transition(tx, doc, { confirmations: next, status: completed ? 'concluida' : 'aguardando_confirmacao',
          ...(completed ? { completedAt: at } : {}) }, completed ? 'Troca concluída. Os livros já estão nos novos acervos.' : 'Recebimento confirmado por um leitor. Aguardando o outro.', uid);
        return null;
      });
      // Tentativas inválidas persistem mesmo quando a resposta é um erro.
      if (error) fail('INVALID_CONFIRMATION', error, 400);
      return get(uid, id);
    },
    async review(uid, id, rating, feedback) {
      await firestore.runTransaction(async tx => {
        const doc = await participant(tx, uid, id);
        requireModern(doc); requireState(doc, ['concluida']);
        const reviews = doc.get('reviews') ?? {};
        if (reviews[uid]) {
          if (reviews[uid].rating === rating && reviews[uid].feedback === feedback) return;
          fail('ALREADY_REVIEWED', 'Sua avaliação já foi registrada.');
        }
        const other = (doc.get('participants') as string[]).find(p => p !== uid)!;
        const target = await tx.get(users.doc(other));
        if (!target.exists) fail('PROFILE_NOT_FOUND', 'Perfil do leitor não encontrado.');
        const at = now();
        const review = { rating, feedback, createdAt: at };
        tx.set(firestore.collection('reviews').doc(hash(id + ':' + uid)), { ...review, swapId: id, authorId: uid, targetId: other });
        tx.update(doc.ref, { reviews: { ...reviews, [uid]: review }, updatedAt: at });
        tx.update(target.ref, { ratingSum: FieldValue.increment(rating), ratingCount: FieldValue.increment(1), updatedAt: FieldValue.serverTimestamp() });
      });
      return get(uid, id);
    },
    async incident(uid, id, reason, source = 'troca') {
      await firestore.runTransaction(async tx => {
        const doc = await participant(tx, uid, id);
        requireModern(doc);
        if (doc.get('status') === 'em_disputa') return;
        requireState(doc, ['pendente', 'aceita', 'agendada', 'aguardando_confirmacao']);
        const incident = { reason, openedBy: uid, openedAt: now(), source };
        tx.set(doc.ref.collection('incidents').doc(randomUUID()), incident);
        transition(tx, doc, { status: 'em_disputa', incident, statusBeforeDispute: doc.get('status') }, 'Denúncia registrada para análise do administrador. O pedido está suspenso.', uid);
      });
      return get(uid, id);
    },
    async resolve(moderatorId, id, action, reason) {
      await firestore.runTransaction(async tx => {
        const doc = await tx.get(swaps.doc(id));
        if (!doc.exists) fail('SWAP_NOT_FOUND', 'Troca não encontrada.', 404);
        requireModern(doc); requireState(doc, ['em_disputa']);
        const pair = await bookPair(tx, doc);
        if (action === 'cancel') { release(tx, pair, id); releaseCredit(tx, doc); }
        tx.set(doc.ref.collection('resolutions').doc(randomUUID()), { moderatorId, action, reason, createdAt: now() });
        transition(tx, doc, { status: action === 'cancel' ? 'cancelada' : doc.get('statusBeforeDispute'), incident: null,
          ...(action === 'cancel' ? { closedBy: moderatorId, closedAt: now() } : {}) }, 'Análise encerrada: ' + reason, moderatorId);
      });
    },
    async sendMessage(uid, id, text, messageId = randomUUID()) {
      const result = await firestore.runTransaction(async tx => {
        const doc = await participant(tx, uid, id);
        const ref = doc.ref.collection('messages').doc('text-' + hash(uid + ':' + messageId));
        const existing = await tx.get(ref);
        if (existing.exists) {
          if (existing.get('text') !== text) fail('MESSAGE_CONFLICT', 'Identificador já usado por outra mensagem.');
          return { id: ref.id, ...existing.data() } as Omit<SwapMessage, 'senderName'>;
        }
        requireState(doc, ACTIVE);
        const sentAt = doc.get('lastSentAt')?.[uid];
        if (sentAt && Date.now() - Date.parse(sentAt) < 750) fail('RATE_LIMIT', 'Aguarde um instante para enviar outra mensagem.', 429);
        const at = now();
        const message = { senderId: uid, text, timestamp: at, kind: 'text' as const };
        tx.set(ref, message);
        tx.update(doc.ref, { lastSentAt: { ...(doc.get('lastSentAt') ?? {}), [uid]: at },
          lastMessageAt: at, lastMessageSender: uid, updatedAt: at });
        const other = (doc.get('participants') as string[]).find(p => p !== uid)!;
        tx.set(users.doc(other).collection('notifications').doc(id + '-' + ref.id),
          { swapId: id, text: 'Nova mensagem na troca.', createdAt: at, read: false });
        return { id: ref.id, ...message };
      });
      const summaries = await loadUserSummaries(firestore, [uid]);
      return { ...result, senderName: summaries.get(uid)?.name ?? 'Leitor da Comunidade' };
    },
    async messages(uid, id, cursor) {
      await get(uid, id);
      const collection = swaps.doc(id).collection('messages');
      let query = collection.orderBy('timestamp', 'desc').orderBy('__name__', 'desc').limit(51);
      if (cursor) {
        const last = await collection.doc(cursor).get();
        if (!last.exists) fail('INVALID_CURSOR', 'Página de mensagens inválida.', 400);
        query = query.startAfter(last);
      }
      const page = await query.get();
      const docs = page.docs.slice(0, 50);
      const summaries = await loadUserSummaries(firestore, docs.map(d => d.get('senderId')).filter(id => id !== 'system'));
      const messages = docs.reverse().map(d => ({ id: d.id, ...d.data(),
        senderName: d.get('senderId') === 'system' ? 'REler' : summaries.get(d.get('senderId'))?.name ?? 'Leitor da Comunidade' } as SwapMessage));
      return { messages, nextCursor: page.size > 50 ? messages[0].id : null };
    },
    async read(uid, id, timestamp) {
      await firestore.runTransaction(async tx => {
        const doc = await participant(tx, uid, id);
        const readAt = doc.get('readAt') ?? {};
        const at = timestamp < now() ? timestamp : now();
        if (at > (readAt[uid] ?? '')) tx.update(doc.ref, { readAt: { ...readAt, [uid]: at } });
      });
      const alerts = await users.doc(uid).collection('notifications').where('swapId', '==', id).where('read', '==', false).limit(200).get();
      const batch = firestore.batch();
      for (const alert of alerts.docs) if (alert.get('createdAt') <= timestamp && alert.get('createdAt') <= now()) batch.update(alert.ref, { read: true });
      if (alerts.size) await batch.commit();
    },
  };
}

export class FirestoreSwapRepository {
  private readonly service: SwapService;

  constructor(
    private readonly db: Firestore,
    options: { proposalTtlHours?: number; tokenTtlSeconds?: number } = {},
  ) {
    this.service = createSwapRepository(db, options);
  }

  async propose(uid: string, input: ProposeSwapInput): Promise<SwapView>;
  async propose(input: {
    requester: { uid: string };
    bookId?: string;
    requestedBookId?: string;
    offeredBookId?: string;
    swapType?: 'credits' | 'book';
    kind?: 'troca' | 'doacao';
    meetingPoint?: string;
    message?: string;
    requestId?: string;
  }): Promise<SwapView>;
  async propose(
    uidOrInput:
      | string
      | {
          requester: { uid: string };
          bookId?: string;
          requestedBookId?: string;
          offeredBookId?: string;
          swapType?: 'credits' | 'book';
          kind?: 'troca' | 'doacao';
          meetingPoint?: string;
          message?: string;
          requestId?: string;
        },
    maybeInput?: ProposeSwapInput,
  ): Promise<SwapView> {
    if (typeof uidOrInput === 'string') {
      return this.service.propose(uidOrInput, maybeInput!);
    }

    const requesterUid = uidOrInput.requester.uid;
    await assertPendingProposalLimit(this.db, requesterUid);
    const kind =
      uidOrInput.kind ?? (uidOrInput.swapType === 'credits' ? 'doacao' : 'troca');
    const requestedBookId = uidOrInput.requestedBookId ?? uidOrInput.bookId ?? '';

    return this.service.propose(requesterUid, {
      kind,
      requestedBookId,
      offeredBookId: uidOrInput.offeredBookId,
      meetingPoint: uidOrInput.meetingPoint,
      message: uidOrInput.message,
      requestId: uidOrInput.requestId,
    });
  }
}
